import { describe, it, expect } from 'vitest';
import { ownedVillageName, defaultVillageName } from '../src/logic/villageName.js';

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

describe("a new account's first village name (v0.15.8: never a cut word)", () => {
  it('"<username>\'s Village" when it fits in 20 characters', () => {
    expect(defaultVillageName('Kim')).toBe("Kim's Village");
    expect(defaultVillageName('Kebahon')).toBe("Kebahon's Village");
  });

  it('exactly 20 characters still fits; one over becomes "Home Village"', () => {
    expect(defaultVillageName('ABCDEFGHIJ')).toBe("ABCDEFGHIJ's Village"); // 10 + 10 = 20
    expect("ABCDEFGHIJ's Village".length).toBe(20);
    expect(defaultVillageName('ABCDEFGHIJK')).toBe('Home Village'); // 21: was "ABCDEFGHIJK's Villag"
  });

  it('a very long username (16, the most allowed) gets "Home Village", which visits as "<owner>\'s Home Village"', () => {
    expect(defaultVillageName('BrainrotBoss')).toBe('Home Village'); // was "BrainrotBoss's Villa"
    expect(defaultVillageName('ABCDEFGHIJKLMNOP')).toBe('Home Village');
    expect(ownedVillageName('BrainrotBoss', defaultVillageName('BrainrotBoss'))).toBe("BrainrotBoss's Home Village");
    expect(ownedVillageName('Kim', defaultVillageName('Kim'))).toBe("Kim's Village");
  });

  it('respects another limit, and copes with no name', () => {
    expect(defaultVillageName('Kim', 12)).toBe('Home Village');
    expect(defaultVillageName('Kim', 13)).toBe("Kim's Village");
    expect(defaultVillageName('')).toBe('Home Village');
  });
});
