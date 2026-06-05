import * as dgram from "dgram";
import { handleDnsMessage } from "./handler";
import { parseResolverArg } from "./config";

const SERVER_PORT = 2053;
const SERVER_HOST = "127.0.0.1";

const resolver = parseResolverArg();

const udpSocket: dgram.Socket = dgram.createSocket("udp4");
udpSocket.bind(SERVER_PORT, SERVER_HOST);

console.log(`DNS server is running on ${SERVER_HOST}:${SERVER_PORT}`);

udpSocket.on("message", async (data: Buffer, remoteAddr: dgram.RemoteInfo) => {
  try {
    console.log(`Received data from ${remoteAddr.address}:${remoteAddr.port}`);
    const response = await handleDnsMessage(data, resolver);
    udpSocket.send(response, remoteAddr.port, remoteAddr.address);
  } catch (e) {
    console.log(`Error sending data: ${e}`);
  }
});
