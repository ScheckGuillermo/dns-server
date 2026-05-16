import * as dgram from "dgram";

const udpSocket: dgram.Socket = dgram.createSocket("udp4");
udpSocket.bind(2053, "127.0.0.1");

udpSocket.on("message", (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
    try {
        console.log(`Received data from ${remoteAddr.address}:${remoteAddr.port}`);

        // Parse the request
        const reqHeader = parseHeader(data);

        const questions: DnsQuestion[] = [];
        let offset = 12;
        for (let i = 0; i < reqHeader.qdCount; i++) {
            const { question, offset: newOffset } = parseQuestion(data, offset);
            questions.push(question);
            offset = newOffset;
        }

        // Encode the response
        const resHeader = writeHeader({
            id: reqHeader.id,
            qr: 1,
            opcode: reqHeader.opcode,
            aa: 0,
            tc: 0,
            rd: reqHeader.rd,
            ra: 0,
            z: 0,
            rcode: reqHeader.opcode === 0 ? 0 : 4, // If it's a standard query, no error. Otherwise, set Not Implemented. 
            qdCount: questions.length,
            anCount: questions.length,
            nsCount: 0,
            arCount: 0
        })

        const resQuestions = questions.map((q) => writeQuestion({name: q.name, type: 1, class: 1}));

        const resAnswers = questions.map((q) => writeAnswer({
            name: q.name,
            type: 1,
            class: 1,
            ttl: 60,
            rdata: encodeIPv4("8.8.8.8")}));


        const response = Buffer.concat([resHeader, ...resQuestions, ...resAnswers]);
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

function parseHeader(data: Buffer): DnsHeader {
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

function encodeDomainName(name: string): Buffer {
    const labels = name.split(".");
    const parts: Buffer[] = [];

    for (const label of labels) {
        const lengthByte = Buffer.from([label.length]);
        const labelBytes = Buffer.from(label, "ascii");
        parts.push(lengthByte, labelBytes);
    }

    parts.push(Buffer.from([0x00])); // Null byte to terminate the domain name

    return Buffer.concat(parts);
}

function parseDomainName(data: Buffer, startOffset: number): { name: string; offset: number } {
    const labels: string[] = [];
    let offset = startOffset;
    let jumped = false;
    let offsetAfterPointer = startOffset;

    while (true) {
        const length = data.readUInt8(offset);

        if((length & 0xC0) === 0xC0) { // Pointer
            const byte1 = data.readUInt8(offset);
            const byte2 = data.readUInt8(offset + 1);
            const pointerOffset = ((byte1 & 0x3F) << 8) | byte2;

            if(!jumped) {
                offsetAfterPointer = offset + 2; // Save the position after the pointer for later
                jumped = true;
            }

            offset = pointerOffset; // Jump to the pointer offset
            continue;
        }

        offset += 1;

        if (length === 0) {
            break; // End of domain name
        }

        const label = data.toString("ascii", offset, offset + length);
        labels.push(label);
        offset += length;
    }

    return {
        name: labels.join("."),
        offset: jumped ? offsetAfterPointer : offset
    };
}

function parseQuestion(data: Buffer, offset: number): { question: DnsQuestion; offset: number } {
    const { name, offset: afterName } = parseDomainName(data, offset);
    
    const type = data.readUInt16BE(afterName);
    const qclass = data.readUInt16BE(afterName + 2);

    return {
        question: {
            name,
            type,
            class: qclass
        },
        offset: afterName + 4
    };
}

function writeQuestion(question: DnsQuestion): Buffer {
    const nameBuffer = encodeDomainName(question.name);

    const typeAndClass = Buffer.alloc(4);
    typeAndClass.writeUInt16BE(question.type, 0);
    typeAndClass.writeUInt16BE(question.class, 2);

    return Buffer.concat([nameBuffer, typeAndClass]);

}

function encodeIPv4(ip: string): Buffer {
    const parts = ip.split(".").map(Number);
    return Buffer.from(parts);
}

function writeAnswer(answer: DnsAnswer): Buffer {
    const nameBuffer = encodeDomainName(answer.name);

    const fixedPart = Buffer.alloc(10);
    fixedPart.writeUInt16BE(answer.type, 0);
    fixedPart.writeUInt16BE(answer.class, 2);
    fixedPart.writeUInt32BE(answer.ttl, 4);
    fixedPart.writeUInt16BE(answer.rdata.length, 8);

    return Buffer.concat([nameBuffer, fixedPart, answer.rdata]);
}

// Interfaces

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

interface DnsQuestion {
    name: string;
    type: number;
    class: number;
}

interface DnsAnswer {
    name: string;
    type: number;
    class: number;
    ttl: number;
    rdata: Buffer;
}