package zeppbridge

import org.json.JSONException
import org.json.JSONObject

internal class CompleteRequest(
    val createdAt: Long,
    val durationMs: Long,
    val codec: String,
    val byteLength: Long,
    val chunkCount: Int,
    val sha256: String,
) {
    companion object {
        const val MAX_CHUNKS = 1024
        const val MAX_FILE_BYTES = MAX_CHUNKS * 48L * 1024
        private const val CODEC = "zepp-opus"
        private val SHA = Regex("[0-9a-f]{64}")

        /** The request, or the reason why it is refused (references/protocol.md, "Outcomes"). */
        fun parse(body: String): Pair<CompleteRequest?, String?> {
            val request = try {
                val json = JSONObject(body)
                if (json.getInt("protocolVersion") != BridgeServer.PROTOCOL_VERSION) return null to "version"
                CompleteRequest(
                    json.getLong("createdAt"), json.getLong("durationMs"), json.getString("codec"),
                    json.getLong("byteLength"), json.getInt("chunkCount"), json.getString("sha256"),
                )
            } catch (e: JSONException) {
                return null to "format"
            }
            return with(request) {
                when {
                    createdAt <= 0 || durationMs < 0 || codec != CODEC || byteLength < 1 || !SHA.matches(sha256) -> null to "format"
                    chunkCount !in 1..MAX_CHUNKS || byteLength > MAX_FILE_BYTES -> null to "size"
                    chunkCount > byteLength -> null to "format"
                    else -> request to null
                }
            }
        }
    }
}
