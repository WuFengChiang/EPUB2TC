// Basic test to verify Jest setup is working
describe('Jest Setup', () => {
  it('should run tests successfully', () => {
    expect(true).toBe(true);
  });

  it('should have access to Node.js environment', () => {
    expect(process.env['NODE_ENV']).toBeDefined();
  });
});
