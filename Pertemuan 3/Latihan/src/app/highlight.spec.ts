import { TestBed } from '@angular/core/testing';
import { Highlight } from './highlight';

describe('Highlight', () => {
  it('should create an instance', () => {
    const directive = TestBed.runInInjectionContext(() => new Highlight());
    expect(directive).toBeTruthy();
  });
});
