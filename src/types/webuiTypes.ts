type TDbListValues = Record<string, string | number | boolean>;

export interface IDbListData {
    names: string[];
    entries: { name: string; label?: string; values: TDbListValues }[]; // what's in the list now
    options?: Record<string, { name: string; options: { value: string; name: string }[] }[]>; // of enum columns, grouped
}

export type TDbListUpdate = { name: string; values: TDbListValues } | { name: string; remove: true };
