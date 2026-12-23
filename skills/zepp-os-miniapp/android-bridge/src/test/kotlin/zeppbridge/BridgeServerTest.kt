package zeppbridge

import java.io.InputStream
import java.net.BindException
import java.net.Socket
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class BridgeServerTest {
    @get:Rule val folder = TemporaryFolder()
    private val store = FakeStore()
    private lateinit var files: RecordingFiles
    private var contacts = 0
    private lateinit var server: BridgeServer

    @Before
    fun setUp() {
        files = RecordingFiles(folder.root, store)
        server = BridgeServer(TOKEN, files, port = 0) { contacts++ }
        server.start()
    }

    @After
    fun tearDown() = server.stop()

    @Test
    fun `ping with token answers ok`() {
        val reply = request("GET", "/ping")
        assertEquals(200, reply.status)
        assertEquals("""{"status":"ok","protocolVersion":1}""", reply.body)
        assertEquals(1, contacts)
    }

    @Test
    fun `ping without token is refused`() {
        assertEquals(401, request("GET", "/ping", token = null).status)
        assertEquals(0, contacts)
    }

    @Test
    fun `ping with wrong token is refused`() {
        assertEquals(401, request("GET", "/ping", token = "Secret").status)
        assertEquals(0, contacts)
    }

    @Test
    fun `unknown path is 404`() = assertEquals(404, request("GET", "/other").status)

    @Test
    fun `ping with POST is 405`() = assertEquals(405, request("POST", "/ping").status)

    @Test
    fun `listens on loopback only`() = assertEquals("127.0.0.1", server.hostname)

    @Test
    fun `blank token is rejected`() {
        assertThrows(IllegalArgumentException::class.java) { BridgeServer("", files) }
        assertThrows(IllegalArgumentException::class.java) { BridgeServer("  ", files) }
    }

    @Test
    fun `busy port throws BindException`() {
        val second = BridgeServer(TOKEN, files, port = server.listeningPort)
        assertThrows(BindException::class.java) { second.start() }
    }

    @Test
    fun `refused body does not corrupt next request`() {
        Socket("127.0.0.1", server.listeningPort).use { socket ->
            socket.soTimeout = 5000
            socket.send("POST", "/ping", token = null, body = "x".repeat(1000))
            val refused = socket.getInputStream().readReply()
            assertEquals(401, refused.status)
            if (refused.headers["connection"] == "close") return
            socket.send("GET", "/ping", TOKEN)
            assertEquals(200, socket.getInputStream().readReply().status)
        }
        assertEquals(200, request("GET", "/ping").status)
    }

    @Test
    fun `oversized body is refused`() {
        Socket("127.0.0.1", server.listeningPort).use { socket ->
            socket.soTimeout = 5000
            socket.send("POST", "/ping", TOKEN, declaredLength = 70_000)
            val reply = socket.getInputStream().readReply()
            assertEquals(400, reply.status)
            assertEquals("close", reply.headers["connection"])
            assertTrue("connection still open", socket.getInputStream().read() == -1)
        }
    }

    @Test
    fun `transfer over HTTP`() {
        val sha = "5feceb66ffc86f38d952786c6d696c79c2dbc239dd4e91b46729d73a27fb57e9" // of "0"
        val meta = """{"protocolVersion":1,"createdAt":5,"durationMs":0,"codec":"zepp-opus","byteLength":1,"chunkCount":1,"sha256":"$sha"}"""
        assertEquals("""{"missing":[0],"status":"missing"}""", request("POST", "$RECORDING/complete", body = meta).body)
        assertEquals("""{"status":"accepted"}""", request("POST", "$RECORDING/chunks/0", body = "MA==", encoding = "base64").body)
        store.failNext = true
        assertEquals(500, request("POST", "$RECORDING/complete", body = meta).status)
        assertEquals("""{"status":"imported"}""", request("POST", "$RECORDING/complete", body = meta).body)
        assertEquals(4, contacts)
    }

    @Test
    fun `bad transfers`() {
        assertEquals(401, request("POST", "$RECORDING/chunks/0", token = "no", body = "MA==", encoding = "base64").status)
        assertEquals(400, request("POST", "$RECORDING/chunks/1024", body = "MA==", encoding = "base64").status)
        assertEquals(400, request("POST", "$RECORDING/chunks/0", body = "MA==").status)
        assertEquals(400, request("POST", "$RECORDING/chunks/0", body = "?", encoding = "base64").status)
        assertEquals(405, request("GET", "$RECORDING/complete").status)
        for (id in listOf("..%2F..%2Fx", "a.b", "x".repeat(65))) {
            assertEquals(404, request("POST", "/v1/recordings/$id/complete", body = "{}").status)
        }
        assertEquals(0, folder.root.list()!!.size)
    }

    @Test
    fun `disk error is 500 without details`() {
        server.stop()
        // A file in place of the folder: every write fails with IOException, like a full disk.
        server = BridgeServer(TOKEN, RecordingFiles(folder.newFile("not-a-folder"), store), port = 0)
        server.start()
        val reply = request("POST", "$RECORDING/chunks/0", body = "MA==", encoding = "base64")
        assertEquals(500, reply.status)
        assertEquals("", reply.body)
    }

    private class Reply(val status: Int, val headers: Map<String, String>, val body: String)

    private fun request(method: String, path: String, token: String? = TOKEN, body: String = "", encoding: String? = null): Reply =
        Socket("127.0.0.1", server.listeningPort).use { socket ->
            socket.soTimeout = 5000
            socket.send(method, path, token, body, encoding = encoding)
            socket.getInputStream().readReply()
        }

    private fun Socket.send(
        method: String,
        path: String,
        token: String?,
        body: String = "",
        declaredLength: Int = body.length,
        encoding: String? = null,
    ) {
        val head = buildString {
            append("$method $path HTTP/1.1\r\nhost: 127.0.0.1\r\n")
            if (token != null) append("x-bridge-token: $token\r\n")
            if (encoding != null) append("x-content-encoding: $encoding\r\n")
            if (declaredLength > 0) append("content-length: $declaredLength\r\n")
            append("\r\n")
        }
        getOutputStream().apply { write((head + body).toByteArray()); flush() }
    }

    private fun InputStream.readReply(): Reply {
        fun line(): String = buildString {
            while (true) {
                val c = read()
                if (c == -1 || c == '\n'.code) break
                if (c != '\r'.code) append(c.toChar())
            }
        }
        val status = line().split(" ")[1].toInt()
        val headers = generateSequence { line().ifEmpty { null } }
            .associate { it.substringBefore(":").trim().lowercase() to it.substringAfter(":").trim() }
        val body = ByteArray(headers["content-length"]?.toInt() ?: 0)
        var read = 0
        while (read < body.size) read += read(body, read, body.size - read).also { check(it > 0) }
        return Reply(status, headers, String(body))
    }

    private companion object { const val TOKEN = "secret"; const val RECORDING = "/v1/recordings/a-1" }
}
