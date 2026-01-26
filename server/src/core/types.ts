export type TimeFrequencyPair = {
    timeInSeconds: number;
    frequencyInHz: number;
};

export type Pair = [number, number];

export interface HashPoint {
    hash: string;
    timeInSeconds: number;
    filename: string;
}
