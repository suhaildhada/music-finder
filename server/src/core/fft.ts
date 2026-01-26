export function fft(re: Float32Array, im: Float32Array): void {
    const N = re.length;
    const levels = Math.log2(N);
    if (Math.floor(levels) !== levels) {
        throw new Error("FFT size must be power of 2");
    }

    // Bit-reversal permutation
    for (let i = 0, j = 0; i < N; i++) {
        if (j > i) {
            let tmp = re[i];
            re[i] = re[j];
            re[j] = tmp;

            tmp = im[i];
            im[i] = im[j];
            im[j] = tmp;
        }
        let m = N >> 1;
        while (m >= 1 && j >= m) {
            j -= m;
            m >>= 1;
        }
        j += m;
    }

    // FFT
    for (let size = 2; size <= N; size <<= 1) {
        const half = size >> 1;
        const step = (Math.PI * 2) / size;

        for (let i = 0; i < N; i += size) {
            for (let j = 0; j < half; j++) {
                const k = i + j;
                const l = k + half;

                const angle = step * j;
                const cos = Math.cos(angle);
                const sin = -Math.sin(angle);

                const tre = re[l] * cos - im[l] * sin;
                const tim = re[l] * sin + im[l] * cos;

                re[l] = re[k] - tre;
                im[l] = im[k] - tim;
                re[k] += tre;
                im[k] += tim;
            }
        }
    }
}
