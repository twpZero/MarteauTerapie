import { readResult, withShim } from './GameFrame';

describe('game frame', () => {
  const shimAt = (html: string) => withShim(html).indexOf('<script>(function(){');

  it('puts the shim before the game’s own scripts, never before the doctype', () => {
    expect(shimAt('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">')).toBe(
      '<!DOCTYPE html><html lang="en"><head>'.length,
    );
    expect(shimAt('<!doctype html><html><body><header>')).toBe('<!doctype html><html>'.length);
    expect(shimAt('<!doctype html><canvas></canvas>')).toBe('<!doctype html>'.length);
    expect(shimAt('<canvas></canvas>')).toBe(0);
    expect(withShim('<p>hi</p>')).toContain("type:'marteauterapie:result'");
  });

  it('reads results and ignores anything else', () => {
    expect(readResult({ type: 'marteauterapie:result', score: 80 })).toEqual({ score: 80 });
    expect(readResult({ type: 'marteauterapie:result', passed: true, score: 'x' })).toEqual({
      passed: true,
    });
    expect(readResult({ type: 'marteauterapie:result', score: Infinity })).toBeUndefined();
    expect(readResult({ type: 'other', score: 80 })).toBeUndefined();
    expect(readResult('marteauterapie:result')).toBeUndefined();
    expect(readResult(null)).toBeUndefined();
  });
});
