import * as dgram from "dgram";


export function askResolver(data: Buffer, host: string, port: number): Promise<Buffer> {
    return new Promise((resolve, reject) => {
        const client = dgram.createSocket("udp4");

        client.on("message", (response: Buffer) => {
            client.close();
            resolve(response);
        });

        client.on("error", (err) => {
            client.close();
            reject(err);
        });

        client.send(data, port, host, (err) => {
            if (err) {
                client.close();
                reject(err);
            }
        });


    }
    );
}