import { exportProjectXml, parseProjectXml } from '@/src/lib/project-xml';

describe('Project XML schedules', () => {
  it('imports task dates, duration, progress, notes, and outline level', () => {
    const tasks = parseProjectXml('<Project><Tasks><Task><Name>Build prototype</Name><Start>2026-11-28T08:00:00</Start><Finish>2026-12-01T17:00:00</Finish><Duration>PT16H0M0S</Duration><PercentComplete>25</PercentComplete><OutlineLevel>2</OutlineLevel><Notes>Field test</Notes></Task></Tasks></Project>');
    expect(tasks).toEqual([{ name: 'Build prototype', startDate: '2026-11-28', finishDate: '2026-12-01', durationDays: 2, progress: 25, notes: 'Field test', outlineLevel: 1, isMilestone: false }]);
  });

  it('exports an XML document that can be imported again', () => {
    const xml = exportProjectXml('Offline plan', [{ taskCode: 'T-001', name: 'Review', startDate: '2026-11-28', finishDate: '2026-11-28', durationDays: 1, progress: 100, notes: '', outlineLevel: 0, isMilestone: true }]);
    expect(xml).toContain('<Name>Offline plan</Name>');
    expect(parseProjectXml(xml)[0]).toMatchObject({ name: 'Review', progress: 100, isMilestone: true });
  });
});
