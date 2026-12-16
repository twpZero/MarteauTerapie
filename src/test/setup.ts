import { configure } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';

// Lazy pages that compute coverage for every profile can take over a second to appear on a
// shared CI runner: wait as long as a person would before calling an element missing.
configure({ asyncUtilTimeout: 5000 });
