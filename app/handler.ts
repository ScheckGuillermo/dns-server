import type { DnsHeader, DnsQuestion, Resolver } from "./types";
import { writeHeader, parseHeader, createHeader } from "./header";
import { parseQuestion, writeQuestion } from "./question";
import { writeAnswer, parseAnswer } from "./answer";
import { askResolver } from "./resolver";
import { HEADER_SIZE } from "./constants";

export async function handleDnsMessage(
  data: Buffer,
  resolver: Resolver,
): Promise<Buffer> {
  const reqHeader = parseHeader(data);

  const questions: DnsQuestion[] = [];
  let offset = HEADER_SIZE;
  for (let i = 0; i < reqHeader.qdCount; i++) {
    const { question, offset: newOffset } = parseQuestion(data, offset);
    questions.push(question);
    offset = newOffset;
  }

  const resHeader = writeHeader(
    createHeader({
      id: reqHeader.id,
      qr: 1,
      opcode: reqHeader.opcode,
      rd: reqHeader.rd,
      rcode: reqHeader.opcode === 0 ? 0 : 4,
      qdCount: questions.length,
      anCount: questions.length,
    }),
  );

  const resQuestions = questions.map((q) =>
    writeQuestion({ name: q.name, type: q.type, class: q.class }),
  );

  const resAnswers = await Promise.all(
    questions.map((q) => forwardQuestion(q, resolver, reqHeader)),
  );

  return Buffer.concat([resHeader, ...resQuestions, ...resAnswers]);
}

async function forwardQuestion(
  question: DnsQuestion,
  resolver: Resolver,
  reqHeader: DnsHeader,
): Promise<Buffer> {
  const queryHeader = writeHeader(
    createHeader({
      id: reqHeader.id,
      opcode: reqHeader.opcode,
      rd: reqHeader.rd,
      qdCount: 1,
    }),
  );
  const queryQuestion = writeQuestion({
    name: question.name,
    type: question.type,
    class: question.class,
  });
  const query = Buffer.concat([queryHeader, queryQuestion]);

  const response = await askResolver(query, resolver.host, resolver.port);
  const responseHeader = parseHeader(response);

  if (responseHeader.anCount === 0) {
    return buildEmptyAnswer(question);
  }

  const { answer } = parseAnswer(response, HEADER_SIZE + queryQuestion.length);
  return writeAnswer(answer);
}

// Emitted when the resolver returns no answer (anCount === 0): a placeholder
// answer with empty rdata, so the response's answer count stays in sync with
// its question count.
function buildEmptyAnswer(question: DnsQuestion): Buffer {
  return writeAnswer({
    name: question.name,
    type: question.type,
    class: question.class,
    ttl: 0,
    rdata: Buffer.alloc(0),
  });
}
