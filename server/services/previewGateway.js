const crypto = require('node:crypto');
const httpProxy = require('http-proxy');
const express = require('express');
const env = require('../config/env');
const { protect } = require('../middlewares/authMiddleware');
const Project = require('../models/Project');
const TerminalSession = require('../models/TerminalSession');
const vmService = require('./vmService');

const COOKIE_NAME = 'apex_preview';
const accessNonces = new Map();
const previewClientSockets = new Set();
const previewUpstreamSockets = new Set();
const proxy = httpProxy.createProxyServer({
  autoRewrite: true,
  changeOrigin: true,
  ignorePath: false,
  secure: false,
  ws: true,
});

function encode(value) {
  return Buffer.from(value).toString('base64url');
}

function sign(payload) {
  const body = encode(JSON.stringify(payload));
  const signature = crypto.createHmac('sha256', env.preview.secret).update(body).digest('base64url');
  return `${body}.${signature}`;
}

function verify(token, expectedKind) {
  if (!token || typeof token !== 'string') throw new Error('Preview authorization is required');
  const [body, providedSignature, extra] = token.split('.');
  if (!body || !providedSignature || extra) throw new Error('Invalid preview authorization');
  const expectedSignature = crypto.createHmac('sha256', env.preview.secret).update(body).digest();
  let signature;
  try {
    signature = Buffer.from(providedSignature, 'base64url');
  } catch {
    throw new Error('Invalid preview authorization');
  }
  if (signature.length !== expectedSignature.length || !crypto.timingSafeEqual(signature, expectedSignature)) {
    throw new Error('Invalid preview authorization');
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    throw new Error('Invalid preview authorization');
  }
  if (payload.kind !== expectedKind || !Number.isInteger(payload.exp) || payload.exp <= Date.now()) {
    throw new Error('Preview authorization expired');
  }
  return payload;
}

function issueAccessToken(session, port, owner) {
  const now = Date.now();
  for (const [nonce, expiresAt] of accessNonces) {
    if (expiresAt <= now) accessNonces.delete(nonce);
  }
  const jti = crypto.randomUUID();
  const exp = now + env.preview.accessTokenSeconds * 1000;
  accessNonces.set(jti, exp);
  return sign({ kind: 'access', jti, exp, sessionId: String(session._id), owner: String(owner), port });
}

function exchangeAccessToken(token, sessionId, port) {
  const payload = verify(token, 'access');
  if (payload.sessionId !== sessionId || payload.port !== port || accessNonces.get(payload.jti) !== payload.exp) {
    throw new Error('Invalid preview authorization');
  }
  accessNonces.delete(payload.jti);
  return {
    payload,
    cookie: sign({
      kind: 'cookie',
      exp: Date.now() + env.preview.cookieMinutes * 60 * 1000,
      sessionId,
      owner: payload.owner,
      port,
    }),
  };
}

function parseCookies(header = '') {
  return header.split(';').reduce((cookies, part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return cookies;
    const name = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();
    if (name) cookies[name] = value;
    return cookies;
  }, {});
}

function withoutGatewayCookie(header = '') {
  return header
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith(`${COOKIE_NAME}=`))
    .join('; ');
}

function parsePreviewHost(hostHeader = '') {
  const hostname = hostHeader.toLowerCase().split(':')[0];
  const suffix = `.${env.preview.baseDomain.toLowerCase()}`;
  if (!hostname.endsWith(suffix)) return null;
  const label = hostname.slice(0, -suffix.length);
  const match = label.match(/^([a-f0-9]{24})-(\d{1,5})$/);
  if (!match) return null;
  const port = Number.parseInt(match[2], 10);
  if (!env.vm.previewPorts.includes(port)) return null;
  return { sessionId: match[1], port };
}

function previewHost(sessionId, port) {
  return `${sessionId}-${port}.${env.preview.baseDomain}`;
}

function previewUrl(sessionId, port, accessToken = null) {
  const protocol = env.preview.protocol;
  const defaultPort = protocol === 'https' ? 443 : 80;
  const portSuffix = env.preview.publicPort === defaultPort ? '' : `:${env.preview.publicPort}`;
  const baseUrl = `${protocol}://${previewHost(sessionId, port)}${portSuffix}/`;
  return accessToken ? `${baseUrl}?access=${encodeURIComponent(accessToken)}` : baseUrl;
}

function serializeCookie(value) {
  const attributes = [
    `${COOKIE_NAME}=${value}`,
    'HttpOnly',
    'Path=/',
    'SameSite=None',
    'Secure',
    'Partitioned',
    `Max-Age=${env.preview.cookieMinutes * 60}`,
  ];
  return attributes.join('; ');
}

async function authorizedSession(sessionId, port, owner) {
  if (!env.vm.previewPorts.includes(port)) return null;
  const session = await TerminalSession.findOne({
    _id: sessionId,
    owner,
    status: { $in: ['active', 'idle'] },
  });
  if (!session || !session.vmIp || !await Project.exists({ _id: session.project })) return null;
  return session;
}

function cleanAccessUrl(rawUrl) {
  const url = new URL(rawUrl, 'http://preview.local');
  url.searchParams.delete('access');
  return `${url.pathname}${url.search}`;
}

function setProxyRequestHeaders(proxyRequest, request) {
  proxyRequest.removeHeader('authorization');
  const guestCookies = withoutGatewayCookie(request.headers.cookie);
  if (guestCookies) proxyRequest.setHeader('cookie', guestCookies);
  else proxyRequest.removeHeader('cookie');
}

proxy.on('proxyReq', setProxyRequestHeaders);
proxy.on('proxyReqWs', setProxyRequestHeaders);
proxy.on('open', (socket) => {
  previewUpstreamSockets.add(socket);
  socket.once('close', () => previewUpstreamSockets.delete(socket));
});
proxy.on('proxyRes', (proxyResponse) => {
  delete proxyResponse.headers['x-frame-options'];
  const csp = proxyResponse.headers['content-security-policy'];
  if (csp) {
    proxyResponse.headers['content-security-policy'] = csp
      .split(';')
      .filter((directive) => !directive.trim().toLowerCase().startsWith('frame-ancestors'))
      .join(';');
  }
});
proxy.on('error', (error, request, responseOrSocket) => {
  console.error(`Preview proxy failed: ${error.message}`);
  if (responseOrSocket && typeof responseOrSocket.writeHead === 'function' && !responseOrSocket.headersSent) {
    responseOrSocket.writeHead(502, { 'Content-Type': 'application/json' });
    responseOrSocket.end(JSON.stringify({ message: 'Preview server is unavailable' }));
  } else if (responseOrSocket && typeof responseOrSocket.destroy === 'function') {
    responseOrSocket.destroy();
  }
});

const router = express.Router();
router.post('/:sessionId/:port/access', protect, async (req, res, next) => {
  try {
    const port = Number.parseInt(req.params.port, 10);
    const session = await authorizedSession(req.params.sessionId, port, req.user._id);
    if (!session || !await vmService.isDomainRunning(session.vmDomain)) {
      return res.status(404).json({ message: 'Running VM preview session not found' });
    }
    await vmService.touchPreviewSession(session._id);
    const accessToken = issueAccessToken(session, port, req.user._id);
    return res.json({
      success: true,
      data: {
        port,
        url: previewUrl(session._id, port, accessToken),
        displayUrl: previewUrl(session._id, port),
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
});

async function authenticatePreviewRequest(req, target) {
  const url = new URL(req.url, 'http://preview.local');
  const accessToken = url.searchParams.get('access');
  if (accessToken) {
    const exchanged = exchangeAccessToken(accessToken, target.sessionId, target.port);
    const session = await authorizedSession(target.sessionId, target.port, exchanged.payload.owner);
    if (!session) throw new Error('Preview session is unavailable');
    return { exchangeCookie: exchanged.cookie, session };
  }

  const payload = verify(parseCookies(req.headers.cookie)[COOKIE_NAME], 'cookie');
  if (payload.sessionId !== target.sessionId || payload.port !== target.port) {
    throw new Error('Preview authorization does not match this session');
  }
  const session = await authorizedSession(target.sessionId, target.port, payload.owner);
  if (!session) throw new Error('Preview session is unavailable');
  return { session };
}

async function previewHostMiddleware(req, res, next) {
  const target = parsePreviewHost(req.headers.host);
  if (!target) return next();

  try {
    const authorization = await authenticatePreviewRequest(req, target);
    await vmService.touchPreviewSession(authorization.session._id);
    if (authorization.exchangeCookie) {
      res.setHeader('Set-Cookie', serializeCookie(authorization.exchangeCookie));
      return res.redirect(302, cleanAccessUrl(req.url));
    }
    req.url = new URL(req.url, 'http://preview.local').pathname + new URL(req.url, 'http://preview.local').search;
    return proxy.web(req, res, { target: `http://${authorization.session.vmIp}:${target.port}` });
  } catch (error) {
    return res.status(401).send('Preview authorization failed');
  }
}

function setupPreviewWebSocketGateway(server) {
  server.on('upgrade', async (req, socket, head) => {
    const target = parsePreviewHost(req.headers.host);
    if (!target) return;
    try {
      const authorization = await authenticatePreviewRequest(req, target);
      if (authorization.exchangeCookie) throw new Error('Open the preview page before connecting a WebSocket');
      await vmService.touchPreviewSession(authorization.session._id);
      const interval = setInterval(() => {
        vmService.touchPreviewSession(authorization.session._id).catch(() => {});
      }, 60000);
      interval.unref();
      previewClientSockets.add(socket);
      socket.once('close', () => {
        clearInterval(interval);
        previewClientSockets.delete(socket);
      });
      proxy.ws(req, socket, head, { target: `ws://${authorization.session.vmIp}:${target.port}` });
    } catch (error) {
      socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
      socket.destroy();
    }
  });
}

function closePreviewGateway() {
  for (const socket of previewClientSockets) socket.destroy();
  for (const socket of previewUpstreamSockets) socket.destroy();
  previewClientSockets.clear();
  previewUpstreamSockets.clear();
}

module.exports = {
  closePreviewGateway,
  previewHostMiddleware,
  router,
  setupPreviewWebSocketGateway,
  _private: {
    exchangeAccessToken,
    issueAccessToken,
    parsePreviewHost,
    previewHost,
    serializeCookie,
    verify,
    withoutGatewayCookie,
  },
};
