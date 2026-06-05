import { encodeDomainName, parseDomainName } from "./domain";
import type { DnsAnswer } from "./types";

export function encodeIPv4(ip: string): Buffer {
    const parts = ip.split(".").map(Number);
    return Buffer.from(parts);
}
    
export function writeAnswer(answer: DnsAnswer): Buffer {
    const nameBuffer = encodeDomainName(answer.name);

    const fixedPart = Buffer.alloc(10);
    fixedPart.writeUInt16BE(answer.type, 0);
    fixedPart.writeUInt16BE(answer.class, 2);
    fixedPart.writeUInt32BE(answer.ttl, 4);
    fixedPart.writeUInt16BE(answer.rdata.length, 8);

    return Buffer.concat([nameBuffer, fixedPart, answer.rdata]);
}

export function parseAnswer(data: Buffer, offset: number): { answer: DnsAnswer; offset: number } {
        const { name, offset: afterName } = parseDomainName(data, offset);
        const type = data.readUInt16BE(afterName);
        const qclass = data.readUInt16BE(afterName + 2);
        const ttl = data.readUInt32BE(afterName + 4);
        const rdLength = data.readUInt16BE(afterName + 8);
        const rdata = data.subarray(afterName + 10, afterName + 10 + rdLength);

        return {
            answer: {
                name,
                type,
                class: qclass,
                ttl,
                rdata
            },
            offset: afterName + 10 + rdLength
        };
};