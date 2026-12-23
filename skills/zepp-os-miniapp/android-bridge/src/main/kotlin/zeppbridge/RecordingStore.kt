package zeppbridge

data class ImportedRecording(
    val id: String,
    /** When the recording started, by the watch's clock. */
    val recordedAt: Long,
    /** From the audio itself; the one declared by the watch only if the audio cannot be read. */
    val durationMs: Long,
    val codec: String,
    val byteLength: Long,
    val sha256: String,
)

/** What the protocol needs from the archive. Called on server threads. */
interface RecordingStore {
    /** SHA-256 of the row, deleted recordings included; null if the id was never seen. */
    fun sha256Of(id: String): String?

    /** Idempotent; returns once the row is safely stored. */
    fun insertIfAbsent(recording: ImportedRecording)
}
