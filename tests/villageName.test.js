import { describe, it, expect } from 'vitest';
import { ownedVillageName } from '../src/logic/villageName.js';

describe("a visited village's title (v0.15.7: no doubled owner name)", () => {
  it('puts the owner in front of a plain name', () => {
    expect(ownedVillageName('Kim', 'Farm')).toBe("Kim's Farm");
    expect(ownedVillageName('BrainrotBoss', 'Fortress of Doom')).toBe("BrainrotBoss's Fortress of Doom");
  });

  it('leaves a name that already starts with "<owner>\'s" alone (any capitals, either apostrophe)', () => {
    expect(ownedVillageName('BrainrotBoss', "BrainrotBoss's Villa")).toBe("BrainrotBoss's Villa");
    expect(ownedVillageName('Kim', "Kim's Village")).toBe("Kim's Village");
    expect(ownedVillageName('kim', "KIM'S VILLAGE")).toBe("KIM'S VILLAGE");
    expect(ownedVillageName('Kim', 'Kim’s Village')).toBe('Kim’s Village');
  });

  it('only skips the owner\'s own possessive, not a name that merely starts with the same letters', () => {
    expect(ownedVillageName('Kim', 'Kimberly Town')).toBe("Kim's Kimberly Town");
    expect(ownedVillageName('Kim', "Kimmy's Place")).toBe("Kim's Kimmy's Place");
    expect(ownedVillageName('Kim', "Ann's Village")).toBe("Kim's Ann's Village");
  });

  it('copes with a missing name or owner', () => {
    expect(ownedVillageName('Kim', '')).toBe("Kim's village");
    expect(ownedVillageName('', 'Farm')).toBe('Farm');
    expect(ownedVillageName(null, null)).toBe('Village');
  });
});
