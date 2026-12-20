const { isPrivateIp, assertPublicUrl } = require('../src/utils/urlGuard');

describe('isPrivateIp', () => {
  test.each([
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1',
    '169.254.169.254', '0.0.0.0', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1',
  ])('%s is private', (ip) => expect(isPrivateIp(ip)).toBe(true));

  test.each(['8.8.8.8', '93.184.216.34', '172.32.0.1', '2606:4700:4700::1111'])('%s is public', (ip) =>
    expect(isPrivateIp(ip)).toBe(false)
  );
});

describe('assertPublicUrl', () => {
  const original = process.env.ALLOW_PRIVATE_URLS;
  beforeEach(() => { process.env.ALLOW_PRIVATE_URLS = 'false'; });
  afterAll(() => { process.env.ALLOW_PRIVATE_URLS = original; });

  test('rejects non-http protocols', async () => {
    await expect(assertPublicUrl('file:///etc/passwd')).rejects.toMatchObject({ status: 400 });
    await expect(assertPublicUrl('ftp://example.com')).rejects.toMatchObject({ status: 400 });
  });
  test('rejects garbage', async () => {
    await expect(assertPublicUrl('not a url')).rejects.toMatchObject({ status: 400 });
  });
  test('rejects loopback and metadata IPs without DNS', async () => {
    await expect(assertPublicUrl('http://127.0.0.1:3000')).rejects.toMatchObject({ status: 400 });
    await expect(assertPublicUrl('http://169.254.169.254/latest/meta-data')).rejects.toMatchObject({ status: 400 });
    await expect(assertPublicUrl('http://[::1]/')).rejects.toMatchObject({ status: 400 });
  });
  test('allows a public IP literal', async () => {
    await expect(assertPublicUrl('https://8.8.8.8')).resolves.toBeDefined();
  });
});
