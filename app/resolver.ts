import * as dgram from "dgram";

const RESOLVER_TIMEOUT_MS = 5000;

export function askResolver(
  data: Buffer,
  host: string,
  port: number,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const client = dgram.createSocket("udp4");
    let settled = false;

    // Guarantees we release every resource (timer + socket) and settle the
    // promise exactly once, even if several events race (e.g. a send error
    // followed by an "error" event, or a late response after the timeout).
    const finish = (settle: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      client.close();
      settle();
    };

    const timer = setTimeout(
      () =>
        finish(() =>
          reject(
            new Error(
              `Resolver did not respond within ${RESOLVER_TIMEOUT_MS}ms`,
            ),
          ),
        ),
      RESOLVER_TIMEOUT_MS,
    );

    client.on("message", (response: Buffer) => finish(() => resolve(response)));
    client.on("error", (err) => finish(() => reject(err)));

    client.send(data, port, host, (err) => {
      if (err) finish(() => reject(err));
    });
  });
}
