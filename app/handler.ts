import type { DnsQuestion, Resolver } from "./types";
import { writeHeader, parseHeader } from "./header";
import { parseQuestion, writeQuestion } from "./question";
import { writeAnswer, parseAnswer } from "./answer";
import { askResolver } from "./resolver";

export async function handleDnsMessage(data: Buffer, resolver: Resolver): Promise<Buffer> {
  const reqHeader = parseHeader(data);

  const questions: DnsQuestion[] = [];
  let offset = 12;
  for (let i = 0; i < reqHeader.qdCount; i++) {
    const { question, offset: newOffset } = parseQuestion(data, offset);
    questions.push(question);
    offset = newOffset;
  }

  const resHeader = writeHeader({
    id: reqHeader.id,
    qr: 1,
    opcode: reqHeader.opcode,
    aa: 0,
    tc: 0,
    rd: reqHeader.rd,
    ra: 0,
    z: 0,
    rcode: reqHeader.opcode === 0 ? 0 : 4,
    qdCount: questions.length,
    anCount: questions.length,
    nsCount: 0,
    arCount: 0
  });

  const resQuestions = questions.map((q) => writeQuestion({ name: q.name, type: 1, class: 1 }));

  const resAnswers = await Promise.all(questions.map(async (q) => {
    const queryHeader = writeHeader({ id: reqHeader.id, qr: 0, opcode: reqHeader.opcode, aa: 0, tc: 0, rd: reqHeader.rd, ra: 0, z: 0, rcode: 0, qdCount: 1, anCount: 0, nsCount: 0, arCount: 0 });
    const queryQuestion = writeQuestion({ name: q.name, type: 1, class: 1 });
    const query = Buffer.concat([queryHeader, queryQuestion]);
    const response = await askResolver(query, resolver.host, resolver.port);
    const header = parseHeader(response);
    if (header.anCount === 0) {
      return writeAnswer({ name: q.name, type: 1, class: 1, ttl: 0, rdata: Buffer.alloc(0) });
    }
    const { answer } = parseAnswer(response, 12 + queryQuestion.length);
    return writeAnswer(answer);
  }))

  return Buffer.concat([resHeader, ...resQuestions, ...resAnswers]);

}




