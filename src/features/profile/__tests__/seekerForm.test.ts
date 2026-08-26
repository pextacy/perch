import { seekerSchema, type SeekerForm } from '../seekerForm';

const valid: SeekerForm = {
  headline: 'Frontend Developer',
  bio: '',
  experienceYears: '5',
  skillsText: 'react, typescript',
  seniority: 'mid',
  workPref: 'remote',
  salaryMin: '50000',
  salaryMax: '90000',
  salaryVisible: false,
  location: 'İstanbul',
  portfolioUrl: '',
  isOpen: true,
};

describe('seekerSchema bounds', () => {
  it('accepts a well-formed profile', () => {
    expect(seekerSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an out-of-range experience value', () => {
    const result = seekerSchema.safeParse({ ...valid, experienceYears: '999' });
    expect(result.success).toBe(false);
  });

  it('rejects an absurd salary', () => {
    const result = seekerSchema.safeParse({ ...valid, salaryMax: '99999999999' });
    expect(result.success).toBe(false);
  });

  it('still rejects max below min', () => {
    const result = seekerSchema.safeParse({ ...valid, salaryMin: '90000', salaryMax: '50000' });
    expect(result.success).toBe(false);
  });

  it('rejects a whitespace-only headline (trims before length check)', () => {
    const result = seekerSchema.safeParse({ ...valid, headline: '  ' });
    expect(result.success).toBe(false);
  });

  it('rejects skills that parse to nothing (commas/whitespace only)', () => {
    const result = seekerSchema.safeParse({ ...valid, skillsText: ' , , ' });
    expect(result.success).toBe(false);
  });
});
