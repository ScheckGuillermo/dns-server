export interface DnsHeader {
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

export interface DnsQuestion {
    name: string;
    type: number;
    class: number;
}

export interface DnsAnswer {
    name: string;
    type: number;
    class: number;
    ttl: number;
    rdata: Buffer;
}

export interface Resolver {
    host: string;
    port: number;
}