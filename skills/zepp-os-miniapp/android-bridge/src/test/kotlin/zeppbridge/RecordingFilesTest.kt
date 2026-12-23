package zeppbridge

import java.io.File
import java.security.MessageDigest
import java.util.Base64
import kotlin.concurrent.thread
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder

class FakeStore : RecordingStore {
    val rows = mutableMapOf<String, ImportedRecording>()
    var failNext = false

    override fun sha256Of(id: String) = rows[id]?.sha256

    override fun insertIfAbsent(recording: ImportedRecording) {
        if (failNext) {
            failNext = false
            error("disk full")
        }
        rows.putIfAbsent(recording.id, recording)
    }
}

class RecordingFilesTest {
    @get:Rule val folder = TemporaryFolder()
    private val store = FakeStore()
    private val imported = mutableListOf<String>()
    private lateinit var files: RecordingFiles
    private val audio = byteArrayOf(0, 0, 0, 2, 0, 0, 0, 0, 0x08, 1)

    @Before
    fun setUp() {
        files = RecordingFiles(folder.root, store) { imported += it }
    }

    private fun sha(bytes: ByteArray) =
        MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

    private fun meta(vararg changes: Pair<String, String>): String {
        val fields = linkedMapOf(
            "protocolVersion" to "1", "createdAt" to "5", "durationMs" to "999", "codec" to "\"zepp-opus\"",
            "byteLength" to "10", "chunkCount" to "2", "sha256" to "\"${sha(audio)}\"",
        ) + changes
        return fields.entries.joinToString(",", "{", "}") { "\"${it.key}\":${it.value}" }
    }

    private fun send(id: String, bytes: ByteArray = audio) {
        files.saveChunk(id, 0, Base64.getEncoder().encode(bytes.copyOfRange(0, 6)))
        files.saveChunk(id, 1, Base64.getEncoder().encode(bytes.copyOfRange(6, bytes.size)))
    }

    private fun status(id: String = "a", body: String = meta()) = files.complete(id, body).getString("status")
    private fun reason(body: String) = files.complete("a", body).getString("reason")
    private fun missing() = files.complete("a", meta()).getJSONArray("missing").toString()

    @Test
    fun `missing, imported, duplicate`() {
        assertEquals("[0,1]", missing())
        files.saveChunk("a", 1, Base64.getEncoder().encode(byteArrayOf(9)))
        assertEquals("[0]", missing())
        send("a") // overwrites the wrong chunk
        assertEquals("imported", status())
        assertEquals("duplicate", status())
        assertArrayEquals(audio, files.original("a").readBytes())
        assertFalse(File(folder.root, "incoming/a").exists())
        assertEquals(ImportedRecording("a", 5, 20, "zepp-opus", 10, sha(audio)), store.rows["a"])
        assertEquals(listOf("a"), imported)
    }

    @Test
    fun `corrupted content restarts from scratch`() {
        send("a", audio.copyOf().also { it[9] = 7 })
        assertEquals("hash", reason(meta()))
        assertEquals("[0,1]", missing())
        assertTrue(store.rows.isEmpty())
    }

    @Test
    fun `deleted recording does not come back`() {
        send("a")
        status()
        files.delete("a")
        assertEquals("duplicate", status())
        assertFalse(files.original("a").exists())
    }

    @Test
    fun `same id with other content is a conflict`() {
        send("a")
        status()
        assertEquals("conflict", reason(meta("sha256" to "\"${sha(byteArrayOf(1))}\"")))
    }

    @Test
    fun `row lost between file and database is added later`() {
        send("a")
        store.failNext = true
        assertThrows(IllegalStateException::class.java) { status() }
        assertTrue(files.original("a").exists())
        assertEquals("imported", status())
        assertEquals(1, store.rows.size)
    }

    @Test
    fun `invalid metadata`() {
        assertEquals("version", reason(meta("protocolVersion" to "2")))
        for (count in listOf("0", "1025")) assertEquals("size", reason(meta("chunkCount" to count)))
        assertEquals("size", reason(meta("byteLength" to "50331649")))
        val wrong = listOf(
            "codec" to "\"audio/ogg\"", "sha256" to "\"${sha(audio).uppercase()}\"", "durationMs" to "-1",
            "createdAt" to "0", "chunkCount" to "11", "byteLength" to "null",
        )
        for (change in wrong) assertEquals(change.first, "format", reason(meta(change)))
        assertEquals("format", reason("not json"))
    }

    @Test
    fun `concurrent complete of one recording imports it once`() {
        send("a")
        val answers = java.util.Collections.synchronizedList(mutableListOf<String>())
        List(2) { thread { answers += status() } }.forEach { it.join() }
        assertEquals(setOf("imported", "duplicate"), answers.toSet())
        assertEquals(listOf("a"), imported)
    }

    @Test
    fun `ogg is created once and deleted with the original`() {
        send("a")
        status()
        assertTrue(files.ogg("a").exists())
        files.delete("a")
        assertEquals(0, File(folder.root, "recordings").list()!!.size)
    }
}
