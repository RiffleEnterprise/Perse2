// the parts of an RCSB search response that the app reads
export interface RcsbSearchResponse {
  result_set: { identifier: string }[];
}
