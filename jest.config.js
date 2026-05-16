module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  collectCoverageFrom: ['app/**/*.js'],
  coveragePathIgnorePatterns: ['/node_modules/', '/tests/'],
};
