package zeppbridge

import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.Base64
import org.json.JSONArray
import org.json.JSONObject

/**
 * The audio on disk, and the import of a recording: chunks, check, file, row.
 * Contract: references/protocol.md of the zepp-os-miniapp skill.
 *
 * @param onImported called with the id of each new recording; must return at once.
 */
class RecordingFiles(
    private val root: File,
    private val store: RecordingStore,
    private val onImported: (String) -> Unit = {},
) {
    private val recordings = File(root, "recordings")

    /** @throws IllegalArgumentException if the body is not base64. */
    @Synchronized
    fun saveChunk(id: String, index: Int, body: ByteArray) {
        val bytes = Base64.getDecoder().decode(body)
        val dir = incoming(id).apply { mkdirs() }
        val tmp = File(dir, "$index.tmp")
        tmp.writeBytes(bytes)
        check(tmp.renameTo(File(dir, "$index.part")))
    }

    @Synchronized
    fun complete(id: String, body: String): JSONObject {
        val (request, refusal) = CompleteRequest.parse(body)
        if (request == null) return rejected(checkNotNull(refusal))

        val target = original(id)
        val known = store.sha256Of(id) ?: if (target.exists()) sha256(target) else null
        if (known != null && known != request.sha256) return rejected("conflict")
        if (store.sha256Of(id) != null) return status("duplicate")

        // A file without its row: the process died between the two. Only the row is missing.
        if (!target.exists()) {
            val dir = incoming(id)
            val missing = (0 until request.chunkCount).filterNot { File(dir, "$it.part").exists() }
            if (missing.isNotEmpty()) return status("missing").put("missing", JSONArray(missing))
            if (!assemble(dir, request, target)) return rejected("hash")
        }
        store.insertIfAbsent(
            ImportedRecording(
                id, request.createdAt, duration(target) ?: request.durationMs,
                request.codec, request.byteLength, request.sha256,
            ),
        )
        incoming(id).deleteRecursively()
        onImported(id)
        return status("imported")
    }

    /** False, with the chunks thrown away, if the content is not the declared one. */
    private fun assemble(dir: File, request: CompleteRequest, target: File): Boolean {
        val tmp = File(dir, "full.tmp")
        FileOutputStream(tmp).use { out ->
            for (i in 0 until request.chunkCount) File(dir, "$i.part").inputStream().use { it.copyTo(out) }
            out.fd.sync()
        }
        if (tmp.length() != request.byteLength || sha256(tmp) != request.sha256) {
            dir.deleteRecursively()
            return false
        }
        recordings.mkdirs()
        check(tmp.renameTo(target))
        return true
    }

    /** The playable copy, created on first use. The original is never touched. */
    @Synchronized
    fun ogg(id: String): File {
        val ogg = File(recordings, "$id.ogg")
        if (!ogg.exists()) {
            val bytes = ZeppOpus.toOgg(ZeppOpus.packets(original(id).readBytes()))
            val tmp = File(recordings, "$id.ogg.tmp")
            tmp.writeBytes(bytes)
            check(tmp.renameTo(ogg))
        }
        return ogg
    }

    fun original(id: String) = File(recordings, "$id.zopus")

    /** Only the files: the archive keeps the row, or the watch could bring the recording back. */
    @Synchronized
    fun delete(id: String) {
        for (extension in listOf("zopus", "ogg")) File(recordings, "$id.$extension").delete()
    }

    private fun incoming(id: String) = File(root, "incoming/$id")

    private fun status(status: String) = JSONObject().put("status", status)

    private fun rejected(reason: String) = status("rejected").put("reason", reason)

    internal companion object {
        /** null if the audio has no readable packet. */
        fun duration(file: File): Long? = ZeppOpus.durationMs(ZeppOpus.packets(file.readBytes())).takeIf { it > 0 }

        fun sha256(file: File): String {
            val digest = MessageDigest.getInstance("SHA-256")
            file.inputStream().use { input ->
                val buffer = ByteArray(8192)
                while (true) {
                    val read = input.read(buffer)
                    if (read < 0) break
                    digest.update(buffer, 0, read)
                }
            }
            return digest.digest().joinToString("") { "%02x".format(it) }
        }
    }
}
