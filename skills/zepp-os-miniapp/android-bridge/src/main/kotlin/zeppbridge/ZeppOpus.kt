package zeppbridge

import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder

/**
 * The watch's `.opus` is not Ogg: it is a sequence of
 * `[4 bytes length, big-endian][4 bytes to skip][Opus packet]`, 16 kHz mono.
 */
object ZeppOpus {
    private const val GRANULE_RATE = 48_000

    /** Stops without failing at the first truncated or implausible packet. */
    fun packets(bytes: ByteArray): List<ByteArray> {
        val buffer = ByteBuffer.wrap(bytes)
        val packets = mutableListOf<ByteArray>()
        while (buffer.remaining() > 8) {
            val length = buffer.int
            buffer.int
            if (length !in 1..buffer.remaining()) break
            packets += ByteArray(length).also { buffer.get(it) }
        }
        return packets
    }

    /** Samples at 48 kHz, the unit of Ogg Opus positions (RFC 6716, 3.1). */
    fun samples(packet: ByteArray): Int {
        val toc = packet[0].toInt() and 0xff
        val config = toc shr 3
        val frame = when {
            config < 12 -> intArrayOf(480, 960, 1920, 2880)[config % 4]
            config < 16 -> intArrayOf(480, 960)[config % 2]
            else -> intArrayOf(120, 240, 480, 960)[config % 4]
        }
        val frames = when (toc and 3) {
            0 -> 1
            1, 2 -> 2
            else -> if (packet.size > 1) packet[1].toInt() and 0x3f else 0
        }
        return frame * frames
    }

    fun durationMs(packets: List<ByteArray>): Long = packets.sumOf { samples(it).toLong() } * 1000 / GRANULE_RATE

    /** Same packets in an Ogg container (RFC 7845), without re-encoding. */
    fun toOgg(packets: List<ByteArray>): ByteArray {
        require(packets.isNotEmpty()) { "no Opus packets" }
        val out = ByteArrayOutputStream()
        val head = le(19).put("OpusHead".toByteArray()).put(1).put(1).putShort(0).putInt(16_000).putShort(0).put(0)
        val vendor = "zepp-bridge".toByteArray()
        val tags = le(16 + vendor.size).put("OpusTags".toByteArray()).putInt(vendor.size).put(vendor).putInt(0)
        var sequence = 0
        out.write(page(head.array(), 2, 0, sequence++))
        out.write(page(tags.array(), 0, 0, sequence++))
        var position = 0L
        packets.forEachIndexed { i, packet ->
            position += samples(packet)
            out.write(page(packet, if (i == packets.lastIndex) 4 else 0, position, sequence++))
        }
        return out.toByteArray()
    }

    // One packet per page: at most 1275 bytes per Opus frame, far below the page limit here.
    private fun page(packet: ByteArray, flags: Int, position: Long, sequence: Int): ByteArray {
        val segments = packet.size / 255 + 1
        require(segments <= 255) { "packet too large" }
        val page = le(27 + segments + packet.size)
            .put("OggS".toByteArray()).put(0).put(flags.toByte()).putLong(position)
            .putInt(SERIAL).putInt(sequence).putInt(0).put(segments.toByte())
        repeat(segments - 1) { page.put(255.toByte()) }
        page.put((packet.size % 255).toByte()).put(packet)
        page.putInt(22, crc(page.array()))
        return page.array()
    }

    private fun le(size: Int) = ByteBuffer.allocate(size).order(ByteOrder.LITTLE_ENDIAN)

    internal fun crc(bytes: ByteArray): Int {
        var crc = 0
        for (byte in bytes) {
            crc = crc xor (byte.toInt() shl 24)
            repeat(8) { crc = if (crc < 0) (crc shl 1) xor 0x04c11db7 else crc shl 1 }
        }
        return crc
    }

    private const val SERIAL = 1
}
