import { describe, expect, it } from 'vitest';
import { projects } from './projects';

describe('portfolio content', () => {
  it('gives each project a unique identifier for linking and disclosure', () => {
    expect(new Set(projects.map(project => project.id)).size).toBe(projects.length);
  });

  it('keeps the timeline in reverse chronological order', () => {
    const years = projects.map(project => Number(project.year.match(/\d{4}/)?.[0]));
    expect(years.every(Number.isFinite)).toBe(true);
    expect(years).toEqual([...years].sort((a, b) => b - a));
  });

  it.each(projects)('$title has a complete case study and valid links', project => {
    for (const value of [project.id, project.title, project.subtitle, project.description, ...project.bullets]) {
      expect(value.trim()).not.toHaveLength(0);
    }
    expect(project.bullets.length).toBeGreaterThan(0);
    if (project.link !== undefined || project.linkLabel !== undefined) {
      expect(project.linkLabel?.trim()).toBeTruthy();
      expect(new URL(project.link ?? '').protocol).toBe('https:');
    }
  });
});
