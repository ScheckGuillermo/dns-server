import * as dgram from "dgram";

// You can use print statements as follows for debugging, they'll be visible when running tests.
console.log("Logs from your program will appear here!");

// TODO: Uncomment the code below to pass the first stage

const udpSocket: dgram.Socket = dgram.createSocket("udp4");
udpSocket.bind(2053, "127.0.0.1");

udpSocket.on("message", (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
    try {
        console.log(`Received data from ${remoteAddr.address}:${remoteAddr.port}`);
        const response = writeHeader({
            id: 1234,
            qr: 1,
            opcode: 0,
            aa: 0,
            tc: 0,
            rd: 0,
            ra: 0,
            z: 0,
            rcode: 0,
            qdCount: 0,
            anCount: 0,
            nsCount: 0,
            arCount: 0
        })
        udpSocket.send(response, remoteAddr.port, remoteAddr.address);
    } catch (e) {
        console.log(`Error sending data: ${e}`);
    }
});

function writeHeader(header: DnsHeader): Buffer {
    const buffer = Buffer.alloc(12);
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

interface DnsHeader {
    id: number;
    qr: number;
    opcode: number;
    aa: number;
    tc: number;
    rd: number;
    ra: number;
    z: number;
    rcode: number;
    qdCount: number;
    anCount: number;
    nsCount: number;
    arCount: number;
}
