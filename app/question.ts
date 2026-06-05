import type { DnsQuestion } from "./types";
import { encodeDomainName, parseDomainName } from "./domain";

export function parseQuestion(data: Buffer, offset: number): { question: DnsQuestion; offset: number } {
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

export function writeQuestion(question: DnsQuestion): Buffer {
    const nameBuffer = encodeDomainName(question.name);

    const typeAndClass = Buffer.alloc(4);
    typeAndClass.writeUInt16BE(question.type, 0);
    typeAndClass.writeUInt16BE(question.class, 2);

    return Buffer.concat([nameBuffer, typeAndClass]);

}