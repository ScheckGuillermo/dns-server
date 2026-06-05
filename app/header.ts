import type { DnsHeader } from "./types";
import { HEADER_SIZE } from "./constants";

const DEFAULT_HEADER: DnsHeader = {
    id: 0, qr: 0, opcode: 0, aa: 0, tc: 0, rd: 0, ra: 0, z: 0, rcode: 0,
    qdCount: 0, anCount: 0, nsCount: 0, arCount: 0
};

export function createHeader(overrides: Partial<DnsHeader>): DnsHeader {
    return { ...DEFAULT_HEADER, ...overrides };
}

export function writeHeader(header: DnsHeader): Buffer {
    const buffer = Buffer.alloc(HEADER_SIZE);
    buffer.writeUInt16BE(header.id, 0);

    //Byte 2: QR (1 bit), Opcode (4 bits), AA (1 bit), TC (1 bit), RD (1 bit)
    const byte2 = (header.qr << 7) | (header.opcode << 3) | (header.aa << 2) | (header.tc << 1) | header.rd << 0;
    const byte3 = (header.ra << 7) | (header.z << 4) | header.rcode << 0;

    buffer.writeUInt8(byte2, 2);
    buffer.writeUInt8(byte3, 3);

    //Bytes 4-11: Counts
    buffer.writeUInt16BE(header.qdCount, 4);
    buffer.writeUInt16BE(header.anCount, 6);
    buffer.writeUInt16BE(header.nsCount, 8);
    buffer.writeUInt16BE(header.arCount, 10);

    return buffer;

}

export function parseHeader(data: Buffer): DnsHeader {
    const id = data.readUInt16BE(0);

    const byte2 = data.readUInt8(2);
    const qr = (byte2 >> 7) & 0x01;
    const opcode = (byte2 >> 3) & 0x0F;
    const aa = (byte2 >> 2) & 0x01;
    const tc = (byte2 >> 1) & 0x01;
    const rd = byte2 & 0x01;

    const byte3 = data.readUInt8(3);
    const ra = (byte3 >> 7) & 0x01;
    const z = (byte3 >> 4) & 0x07;
    const rcode = byte3 & 0x0F;

    const qdCount = data.readUInt16BE(4);
    const anCount = data.readUInt16BE(6);
    const nsCount = data.readUInt16BE(8);
    const arCount = data.readUInt16BE(10);

    return {
        id,
        qr,
        opcode,
        aa,
        tc,
        rd,
        ra,
        z,
        rcode,
        qdCount,
        anCount,
        nsCount,
        arCount
    };
}
