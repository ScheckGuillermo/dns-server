export function encodeDomainName(name: string): Buffer {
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

export function parseDomainName(data: Buffer, startOffset: number): { name: string; offset: number } {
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
