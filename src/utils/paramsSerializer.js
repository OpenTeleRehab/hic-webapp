// Serialize query params the way axios 0.x did: nested objects are sent as
// JSON strings (e.g. filter={"a":1}) instead of axios 1.x bracket notation
// (filter[a]=1), because the APIs json_decode these params.
const encode = (val) => {
  return encodeURIComponent(val)
    .replace(/%3A/gi, ':')
    .replace(/%24/g, '$')
    .replace(/%2C/gi, ',')
    .replace(/%20/g, '+')
    .replace(/%5B/gi, '[')
    .replace(/%5D/gi, ']');
};

const serializeValue = (val) => {
  if (val instanceof Date) {
    return val.toISOString();
  }
  if (val !== null && typeof val === 'object') {
    return JSON.stringify(val);
  }
  return val;
};

const paramsSerializer = (params) => {
  if (params instanceof URLSearchParams) {
    return params.toString();
  }

  const parts = [];
  Object.keys(params).forEach((key) => {
    const val = params[key];
    if (val === null || typeof val === 'undefined') {
      return;
    }

    const isArray = Array.isArray(val);
    const name = isArray ? `${key}[]` : key;
    (isArray ? val : [val]).forEach((v) => {
      parts.push(`${encode(name)}=${encode(serializeValue(v))}`);
    });
  });

  return parts.join('&');
};

export default paramsSerializer;
