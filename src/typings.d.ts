// bio-pv ships no types; these cover the calls the app makes
declare module 'bio-pv/bio-pv.min' {
  export interface Structure {
    select(query: { rnames: string[] }): Structure;
  }
  export interface Viewer {
    resize(width:number, height:number): void;
    clear(): void;
    centerOn(structure: Structure): void;
    ballsAndSticks(name: string, structure: Structure): void;
    cartoon(name: string, structure: Structure): void;
    lines(name: string, structure: Structure): void;
    spheres(name: string, structure: Structure): void;
    autoZoom(): void;
    setZoom(zoom: number): void;
    requestRedraw(): void;
  }
  const pv: {
    Viewer(element: HTMLElement, options: {
      quality: 'low' | 'medium' | 'high';
      width: number;
      height: number;
      antialias: boolean;
      outline: boolean;
    }): Viewer;
    io: { pdb(text: string): Structure };
  };
  export default pv;
}
