package zeppbridge

import fi.iki.elonen.NanoHTTPD
import java.io.DataInputStream
import java.security.MessageDigest

/**
 * Loopback HTTP server the watch reaches through the Zepp app.
 * Contract: references/protocol.md of the zepp-os-miniapp skill.
 *
 * @param onContact called on a server thread after every authenticated ping.
 */
class BridgeServer(
    token: String,
    private val files: RecordingFiles,
    port: Int = DEFAULT_PORT,
    private val onContact: () -> Unit = {},
) : NanoHTTPD("127.0.0.1", port) {

    // A missing header reads as "", so a blank token would let everyone in.
    private val token = token.also { require(it.isNotBlank()) { "blank token" } }.toByteArray()

    override fun serve(session: IHTTPSession): Response {
        val declared = session.headers["content-length"]
        val length = if (declared == null) 0 else declared.toIntOrNull() ?: -1
        if (length !in 0..MAX_BODY) {
            // The body stays unread, so this connection cannot be reused.
            return empty(Response.Status.BAD_REQUEST).apply { addHeader("connection", "close") }
        }
        // Always consume the body, or the next keep-alive request is garbage.
        // Never parseBody(): it writes world-readable temporary files.
        val body = ByteArray(length)
        DataInputStream(session.inputStream).readFully(body)

        val sent = session.headers["x-bridge-token"].orEmpty().toByteArray()
        return when {
            !MessageDigest.isEqual(sent, token) -> empty(Response.Status.UNAUTHORIZED)
            session.uri.startsWith("/v1/recordings/") -> transfer(session, body)
            session.uri != "/ping" -> empty(Response.Status.NOT_FOUND)
            session.method != Method.GET -> empty(Response.Status.METHOD_NOT_ALLOWED)
            else -> {
                onContact()
                json("""{"status":"ok","protocolVersion":$PROTOCOL_VERSION}""")
            }
        }
    }

    private fun transfer(session: IHTTPSession, body: ByteArray): Response {
        val match = TRANSFER.matchEntire(session.uri) ?: return empty(Response.Status.NOT_FOUND)
        if (session.method != Method.POST) return empty(Response.Status.METHOD_NOT_ALLOWED)
        onContact()
        val (id, chunk) = match.destructured
        return try {
            if (chunk.isEmpty()) json(files.complete(id, String(body)).toString()) else saveChunk(session, id, chunk.toInt(), body)
        } catch (e: Exception) {
            // Storage trouble: the watch keeps the recording and tries again. No
            // details in the answer: an IOException carries the path of the file.
            empty(Response.Status.INTERNAL_ERROR)
        }
    }

    private fun saveChunk(session: IHTTPSession, id: String, index: Int, body: ByteArray): Response {
        if (index >= CompleteRequest.MAX_CHUNKS || session.headers["x-content-encoding"] != "base64") {
            return empty(Response.Status.BAD_REQUEST)
        }
        return try {
            files.saveChunk(id, index, body)
            json("""{"status":"accepted"}""")
        } catch (e: IllegalArgumentException) {
            empty(Response.Status.BAD_REQUEST)
        }
    }

    private fun json(body: String) = newFixedLengthResponse(Response.Status.OK, "application/json", body)

    private fun empty(status: Response.Status) = newFixedLengthResponse(status, MIME_PLAINTEXT, "")

    companion object {
        const val DEFAULT_PORT = 8765
        const val PROTOCOL_VERSION = 1
        private val TRANSFER = Regex("/v1/recordings/([A-Za-z0-9_-]{1,64})/(?:complete|chunks/([0-9]{1,4}))")
        private const val MAX_BODY = 64 * 1024
    }
}
