// Minimal QR Code encoder (byte mode, error-correction level M, versions 1-6)
// sufficient for IRON ROOM invite links (~62 bytes fits version 5-M).
// No external service or dependency: the code is rendered locally as SVG.
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
{
    let x = 1;
    for (let i = 0; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100)
            x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++)
        EXP[i] = EXP[i - 255];
}
function gfMul(a, b) {
    return a && b ? EXP[LOG[a] + LOG[b]] : 0;
}
function rsGenerator(degree) {
    let gen = [1];
    for (let i = 0; i < degree; i++) {
        const a = EXP[i];
        const next = new Array(gen.length + 1).fill(0);
        for (let j = 0; j <= gen.length; j++) {
            next[j] = (gen[j] ?? 0) ^ gfMul(gen[j - 1] ?? 0, a);
        }
        gen = next;
    }
    return gen;
}
function rsRemainder(data, degree) {
    const gen = rsGenerator(degree);
    const msg = [...data, ...new Array(degree).fill(0)];
    for (let i = 0; i < data.length; i++) {
        const coef = msg[i];
        if (!coef)
            continue;
        for (let j = 0; j < gen.length; j++)
            msg[i + j] ^= gfMul(gen[j], coef);
    }
    return msg.slice(data.length);
}
const SPECS = {
    1: { total: 26, ecPerBlock: 10, blocks: [[1, 16]] },
    2: { total: 44, ecPerBlock: 16, blocks: [[1, 28]] },
    3: { total: 70, ecPerBlock: 26, blocks: [[1, 44]] },
    4: { total: 100, ecPerBlock: 18, blocks: [[2, 25]] },
    5: { total: 134, ecPerBlock: 24, blocks: [[2, 43]] },
    6: { total: 172, ecPerBlock: 16, blocks: [[4, 27]] },
};
const REMAINDER_BITS = { 1: 0, 2: 7, 3: 7, 4: 7, 5: 7, 6: 7 };
const ALIGNMENT = {
    1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34],
};
function dataCodewords(bytes, version) {
    const spec = SPECS[version];
    const dataTotal = spec.blocks.reduce((sum, [count, dcw]) => sum + count * dcw, 0);
    const bits = [];
    const push = (value, length) => {
        for (let i = length - 1; i >= 0; i--)
            bits.push((value >>> i) & 1);
    };
    push(0b0100, 4);
    push(bytes.length, 8);
    for (const b of bytes)
        push(b, 8);
    const capacity = dataTotal * 8;
    push(0, Math.min(4, capacity - bits.length));
    while (bits.length % 8)
        bits.push(0);
    const out = [];
    for (let i = 0; i < bits.length; i += 8) {
        out.push(bits.slice(i, i + 8).reduce((acc, bit) => (acc << 1) | bit, 0));
    }
    const pads = [0xec, 0x11];
    for (let i = 0; out.length < dataTotal; i++)
        out.push(pads[i % 2]);
    return out;
}
function interleaved(bytes, version) {
    const spec = SPECS[version];
    const data = dataCodewords(bytes, version);
    const blocksData = [];
    const blocksEc = [];
    let offset = 0;
    for (const [count, dcw] of spec.blocks) {
        for (let b = 0; b < count; b++) {
            const slice = data.slice(offset, offset + dcw);
            offset += dcw;
            blocksData.push(slice);
            blocksEc.push(rsRemainder(slice, spec.ecPerBlock));
        }
    }
    const out = [];
    const maxData = Math.max(...blocksData.map((b) => b.length));
    for (let i = 0; i < maxData; i++) {
        for (const block of blocksData)
            if (i < block.length)
                out.push(block[i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
        for (const block of blocksEc)
            out.push(block[i]);
    }
    return out;
}
function formatBits(mask) {
    const data = (0b00 << 3) | mask;
    let value = data << 10;
    for (let i = 14; i >= 10; i--) {
        if (value & (1 << i))
            value ^= 0x537 << (i - 10);
    }
    return ((data << 10) | value) ^ 0x5412;
}
function buildMatrix(version, codewords, mask) {
    const size = version * 4 + 17;
    const modules = Array.from({ length: size }, () => new Array(size).fill(null));
    const set = (x, y, dark) => {
        if (x >= 0 && x < size && y >= 0 && y < size)
            modules[y][x] = dark;
    };
    const finder = (cx, cy) => {
        for (let dy = -4; dy <= 4; dy++) {
            for (let dx = -4; dx <= 4; dx++) {
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                set(cx + dx, cy + dy, dist !== 4 && dist !== 2);
            }
        }
    };
    finder(3, 3);
    finder(size - 4, 3);
    finder(3, size - 4);
    const centers = ALIGNMENT[version];
    for (const cy of centers) {
        for (const cx of centers) {
            const overlap = (cx <= 8 && cy <= 8) || (cx >= size - 9 && cy <= 8) || (cx <= 8 && cy >= size - 9);
            if (overlap)
                continue;
            for (let dy = -2; dy <= 2; dy++) {
                for (let dx = -2; dx <= 2; dx++) {
                    set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
                }
            }
        }
    }
    for (let i = 0; i < size; i++) {
        if (modules[6][i] === null)
            modules[6][i] = i % 2 === 0;
        if (modules[i][6] === null)
            modules[i][6] = i % 2 === 0;
    }
    const formatValue = formatBits(mask);
    const formatBit = (i) => ((formatValue >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++)
        set(8, i, formatBit(i));
    set(8, 7, formatBit(6));
    set(8, 8, formatBit(7));
    set(7, 8, formatBit(8));
    for (let i = 9; i < 15; i++)
        set(14 - i, 8, formatBit(i));
    for (let i = 0; i < 8; i++)
        set(size - 1 - i, 8, formatBit(i));
    for (let i = 8; i < 15; i++)
        set(8, size - 15 + i, formatBit(i));
    set(8, size - 8, true);
    const bits = [];
    for (const cw of codewords)
        for (let i = 7; i >= 0; i--)
            bits.push((cw >>> i) & 1);
    for (let i = 0; i < REMAINDER_BITS[version]; i++)
        bits.push(0);
    const maskFn = (x, y) => {
        switch (mask) {
            case 0: return (x + y) % 2 === 0;
            case 1: return y % 2 === 0;
            case 2: return x % 3 === 0;
            case 3: return (x + y) % 3 === 0;
            case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            case 5: return (x * y) % 2 + (x * y) % 3 === 0;
            case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
            default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
        }
    };
    let bitIndex = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6)
            right = 5;
        for (let vert = 0; vert < size; vert++) {
            const y = upward ? size - 1 - vert : vert;
            for (let j = 0; j < 2; j++) {
                const x = right - j;
                if (modules[y][x] !== null)
                    continue;
                let dark = bitIndex < bits.length ? bits[bitIndex++] === 1 : false;
                if (maskFn(x, y))
                    dark = !dark;
                modules[y][x] = dark;
            }
        }
        upward = !upward;
    }
    return modules.map((row) => row.map((v) => v ?? false));
}
function penalty(modules) {
    const size = modules.length;
    let score = 0;
    const runs = (line) => {
        let runValue = line[0];
        let runLength = 1;
        for (let i = 1; i <= line.length; i++) {
            if (i < line.length && line[i] === runValue)
                runLength++;
            else {
                if (runLength >= 5)
                    score += 3 + (runLength - 5);
                runValue = line[i];
                runLength = 1;
            }
        }
    };
    for (let y = 0; y < size; y++)
        runs(modules[y]);
    for (let x = 0; x < size; x++)
        runs(modules.map((row) => row[x]));
    for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
            const v = modules[y][x];
            if (v === modules[y][x + 1] && v === modules[y + 1][x] && v === modules[y + 1][x + 1])
                score += 3;
        }
    }
    const patterns = [
        [true, false, true, true, true, false, true, false, false, false, false],
        [false, false, false, false, true, false, true, true, true, false, true],
    ];
    const scan = (line) => {
        for (let i = 0; i + 11 <= line.length; i++) {
            const slice = line.slice(i, i + 11);
            if (patterns.some((p) => p.every((v, j) => v === slice[j])))
                score += 40;
        }
    };
    for (let y = 0; y < size; y++)
        scan(modules[y]);
    for (let x = 0; x < size; x++)
        scan(modules.map((row) => row[x]));
    let dark = 0;
    for (const row of modules)
        for (const v of row)
            if (v)
                dark++;
    const percent = (dark * 100) / (size * size);
    const lower = Math.abs(Math.floor(percent / 5) * 5 - 50) / 5;
    const upper = Math.abs(Math.ceil(percent / 5) * 5 - 50) / 5;
    score += Math.min(lower, upper) * 10;
    return score;
}
export function qrMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    for (let version = 1; version <= 6; version++) {
        const spec = SPECS[version];
        const dataTotal = spec.blocks.reduce((sum, [count, dcw]) => sum + count * dcw, 0);
        if (bytes.length <= dataTotal - 2) {
            const codewords = interleaved(bytes, version);
            let best = null;
            let bestScore = Infinity;
            for (let mask = 0; mask < 8; mask++) {
                const matrix = buildMatrix(version, codewords, mask);
                const value = penalty(matrix);
                if (value < bestScore) {
                    bestScore = value;
                    best = matrix;
                }
            }
            return best;
        }
    }
    throw new Error("QR text too long");
}
export function qrSvgDataUri(text) {
    const matrix = qrMatrix(text);
    const size = matrix.length;
    const quiet = 4;
    const total = size + quiet * 2;
    const rects = [];
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (matrix[y][x])
                rects.push(`M${x + quiet} ${y + quiet}h1v1h-1z`);
        }
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges"><rect width="${total}" height="${total}" fill="#ffffff"/><path d="${rects.join("")}" fill="#111111"/></svg>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
