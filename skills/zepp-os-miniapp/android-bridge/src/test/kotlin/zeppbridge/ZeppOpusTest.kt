package zeppbridge

import java.nio.ByteBuffer
import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test

class ZeppOpusTest {
    private fun packet(vararg bytes: Int) = ByteArray(bytes.size) { bytes[it].toByte() }

    private fun file(vararg packets: ByteArray) = packets.fold(ByteArray(0)) { all, packet ->
        all + ByteBuffer.allocate(8 + packet.size).putInt(packet.size).putInt(99).put(packet).array()
    }

    @Test
    fun `packets are split`() {
        val packets = ZeppOpus.packets(file(packet(1, 2, 3), packet(4, 5)))
        assertEquals(2, packets.size)
        assertArrayEquals(packet(4, 5), packets[1])
    }

    @Test
    fun `truncated file keeps whole packets`() {
        assertEquals(1, ZeppOpus.packets(file(packet(1, 2, 3), packet(4, 5)).dropLast(1).toByteArray()).size)
        assertEquals(0, ZeppOpus.packets(ByteArray(5)).size)
    }

    @Test
    fun `samples from TOC`() {
        assertEquals(960, ZeppOpus.samples(packet(0x98)))
        assertEquals(1920, ZeppOpus.samples(packet(0x99)))
        assertEquals(960, ZeppOpus.samples(packet(0x08)))
        assertEquals(2880, ZeppOpus.samples(packet(0x0b, 3)))
    }

    @Test
    fun `ogg crc check value`() = assertEquals(0x89a1897f.toInt(), ZeppOpus.crc("123456789".toByteArray()))

    @Test
    fun `no packets cannot be converted`() {
        assertThrows(IllegalArgumentException::class.java) { ZeppOpus.toOgg(emptyList()) }
    }
}
