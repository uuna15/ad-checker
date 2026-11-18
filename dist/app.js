var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/js-binary-schema-parser/lib/index.js
var require_lib = __commonJS({
  "node_modules/js-binary-schema-parser/lib/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.loop = exports.conditional = exports.parse = void 0;
    var parse = function parse2(stream, schema) {
      var result = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : {};
      var parent = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : result;
      if (Array.isArray(schema)) {
        schema.forEach(function(partSchema) {
          return parse2(stream, partSchema, result, parent);
        });
      } else if (typeof schema === "function") {
        schema(stream, result, parent, parse2);
      } else {
        var key = Object.keys(schema)[0];
        if (Array.isArray(schema[key])) {
          parent[key] = {};
          parse2(stream, schema[key], result, parent[key]);
        } else {
          parent[key] = schema[key](stream, result, parent, parse2);
        }
      }
      return result;
    };
    exports.parse = parse;
    var conditional = function conditional2(schema, conditionFunc) {
      return function(stream, result, parent, parse2) {
        if (conditionFunc(stream, result, parent)) {
          parse2(stream, schema, result, parent);
        }
      };
    };
    exports.conditional = conditional;
    var loop = function loop2(schema, continueFunc) {
      return function(stream, result, parent, parse2) {
        var arr = [];
        var lastStreamPos = stream.pos;
        while (continueFunc(stream, result, parent)) {
          var newParent = {};
          parse2(stream, schema, result, newParent);
          if (stream.pos === lastStreamPos) {
            break;
          }
          lastStreamPos = stream.pos;
          arr.push(newParent);
        }
        return arr;
      };
    };
    exports.loop = loop;
  }
});

// node_modules/js-binary-schema-parser/lib/parsers/uint8.js
var require_uint8 = __commonJS({
  "node_modules/js-binary-schema-parser/lib/parsers/uint8.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.readBits = exports.readArray = exports.readUnsigned = exports.readString = exports.peekBytes = exports.readBytes = exports.peekByte = exports.readByte = exports.buildStream = void 0;
    var buildStream = function buildStream2(uint8Data) {
      return {
        data: uint8Data,
        pos: 0
      };
    };
    exports.buildStream = buildStream;
    var readByte = function readByte2() {
      return function(stream) {
        return stream.data[stream.pos++];
      };
    };
    exports.readByte = readByte;
    var peekByte = function peekByte2() {
      var offset = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : 0;
      return function(stream) {
        return stream.data[stream.pos + offset];
      };
    };
    exports.peekByte = peekByte;
    var readBytes = function readBytes2(length) {
      return function(stream) {
        return stream.data.subarray(stream.pos, stream.pos += length);
      };
    };
    exports.readBytes = readBytes;
    var peekBytes = function peekBytes2(length) {
      return function(stream) {
        return stream.data.subarray(stream.pos, stream.pos + length);
      };
    };
    exports.peekBytes = peekBytes;
    var readString = function readString2(length) {
      return function(stream) {
        return Array.from(readBytes(length)(stream)).map(function(value) {
          return String.fromCharCode(value);
        }).join("");
      };
    };
    exports.readString = readString;
    var readUnsigned = function readUnsigned2(littleEndian) {
      return function(stream) {
        var bytes = readBytes(2)(stream);
        return littleEndian ? (bytes[1] << 8) + bytes[0] : (bytes[0] << 8) + bytes[1];
      };
    };
    exports.readUnsigned = readUnsigned;
    var readArray = function readArray2(byteSize, totalOrFunc) {
      return function(stream, result, parent) {
        var total = typeof totalOrFunc === "function" ? totalOrFunc(stream, result, parent) : totalOrFunc;
        var parser = readBytes(byteSize);
        var arr = new Array(total);
        for (var i = 0; i < total; i++) {
          arr[i] = parser(stream);
        }
        return arr;
      };
    };
    exports.readArray = readArray;
    var subBitsTotal = function subBitsTotal2(bits, startIndex, length) {
      var result = 0;
      for (var i = 0; i < length; i++) {
        result += bits[startIndex + i] && Math.pow(2, length - i - 1);
      }
      return result;
    };
    var readBits = function readBits2(schema) {
      return function(stream) {
        var _byte = readByte()(stream);
        var bits = new Array(8);
        for (var i = 0; i < 8; i++) {
          bits[7 - i] = !!(_byte & 1 << i);
        }
        return Object.keys(schema).reduce(function(res, key) {
          var def = schema[key];
          if (def.length) {
            res[key] = subBitsTotal(bits, def.index, def.length);
          } else {
            res[key] = bits[def.index];
          }
          return res;
        }, {});
      };
    };
    exports.readBits = readBits;
  }
});

// node_modules/js-binary-schema-parser/lib/schemas/gif.js
var require_gif = __commonJS({
  "node_modules/js-binary-schema-parser/lib/schemas/gif.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports["default"] = void 0;
    var _ = require_lib();
    var _uint = require_uint8();
    var subBlocksSchema = {
      blocks: function blocks(stream) {
        var terminator = 0;
        var chunks = [];
        var streamSize = stream.data.length;
        var total = 0;
        for (var size = (0, _uint.readByte)()(stream); size !== terminator; size = (0, _uint.readByte)()(stream)) {
          if (!size) break;
          if (stream.pos + size >= streamSize) {
            var availableSize = streamSize - stream.pos;
            chunks.push((0, _uint.readBytes)(availableSize)(stream));
            total += availableSize;
            break;
          }
          chunks.push((0, _uint.readBytes)(size)(stream));
          total += size;
        }
        var result = new Uint8Array(total);
        var offset = 0;
        for (var i = 0; i < chunks.length; i++) {
          result.set(chunks[i], offset);
          offset += chunks[i].length;
        }
        return result;
      }
    };
    var gceSchema = (0, _.conditional)({
      gce: [{
        codes: (0, _uint.readBytes)(2)
      }, {
        byteSize: (0, _uint.readByte)()
      }, {
        extras: (0, _uint.readBits)({
          future: {
            index: 0,
            length: 3
          },
          disposal: {
            index: 3,
            length: 3
          },
          userInput: {
            index: 6
          },
          transparentColorGiven: {
            index: 7
          }
        })
      }, {
        delay: (0, _uint.readUnsigned)(true)
      }, {
        transparentColorIndex: (0, _uint.readByte)()
      }, {
        terminator: (0, _uint.readByte)()
      }]
    }, function(stream) {
      var codes = (0, _uint.peekBytes)(2)(stream);
      return codes[0] === 33 && codes[1] === 249;
    });
    var imageSchema = (0, _.conditional)({
      image: [{
        code: (0, _uint.readByte)()
      }, {
        descriptor: [{
          left: (0, _uint.readUnsigned)(true)
        }, {
          top: (0, _uint.readUnsigned)(true)
        }, {
          width: (0, _uint.readUnsigned)(true)
        }, {
          height: (0, _uint.readUnsigned)(true)
        }, {
          lct: (0, _uint.readBits)({
            exists: {
              index: 0
            },
            interlaced: {
              index: 1
            },
            sort: {
              index: 2
            },
            future: {
              index: 3,
              length: 2
            },
            size: {
              index: 5,
              length: 3
            }
          })
        }]
      }, (0, _.conditional)({
        lct: (0, _uint.readArray)(3, function(stream, result, parent) {
          return Math.pow(2, parent.descriptor.lct.size + 1);
        })
      }, function(stream, result, parent) {
        return parent.descriptor.lct.exists;
      }), {
        data: [{
          minCodeSize: (0, _uint.readByte)()
        }, subBlocksSchema]
      }]
    }, function(stream) {
      return (0, _uint.peekByte)()(stream) === 44;
    });
    var textSchema = (0, _.conditional)({
      text: [{
        codes: (0, _uint.readBytes)(2)
      }, {
        blockSize: (0, _uint.readByte)()
      }, {
        preData: function preData(stream, result, parent) {
          return (0, _uint.readBytes)(parent.text.blockSize)(stream);
        }
      }, subBlocksSchema]
    }, function(stream) {
      var codes = (0, _uint.peekBytes)(2)(stream);
      return codes[0] === 33 && codes[1] === 1;
    });
    var applicationSchema = (0, _.conditional)({
      application: [{
        codes: (0, _uint.readBytes)(2)
      }, {
        blockSize: (0, _uint.readByte)()
      }, {
        id: function id(stream, result, parent) {
          return (0, _uint.readString)(parent.blockSize)(stream);
        }
      }, subBlocksSchema]
    }, function(stream) {
      var codes = (0, _uint.peekBytes)(2)(stream);
      return codes[0] === 33 && codes[1] === 255;
    });
    var commentSchema = (0, _.conditional)({
      comment: [{
        codes: (0, _uint.readBytes)(2)
      }, subBlocksSchema]
    }, function(stream) {
      var codes = (0, _uint.peekBytes)(2)(stream);
      return codes[0] === 33 && codes[1] === 254;
    });
    var schema = [
      {
        header: [{
          signature: (0, _uint.readString)(3)
        }, {
          version: (0, _uint.readString)(3)
        }]
      },
      {
        lsd: [{
          width: (0, _uint.readUnsigned)(true)
        }, {
          height: (0, _uint.readUnsigned)(true)
        }, {
          gct: (0, _uint.readBits)({
            exists: {
              index: 0
            },
            resolution: {
              index: 1,
              length: 3
            },
            sort: {
              index: 4
            },
            size: {
              index: 5,
              length: 3
            }
          })
        }, {
          backgroundColorIndex: (0, _uint.readByte)()
        }, {
          pixelAspectRatio: (0, _uint.readByte)()
        }]
      },
      (0, _.conditional)({
        gct: (0, _uint.readArray)(3, function(stream, result) {
          return Math.pow(2, result.lsd.gct.size + 1);
        })
      }, function(stream, result) {
        return result.lsd.gct.exists;
      }),
      // content frames
      {
        frames: (0, _.loop)([gceSchema, applicationSchema, commentSchema, imageSchema, textSchema], function(stream) {
          var nextCode = (0, _uint.peekByte)()(stream);
          return nextCode === 33 || nextCode === 44;
        })
      }
    ];
    var _default = schema;
    exports["default"] = _default;
  }
});

// node_modules/gifuct-js/lib/deinterlace.js
var require_deinterlace = __commonJS({
  "node_modules/gifuct-js/lib/deinterlace.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.deinterlace = void 0;
    var deinterlace = function deinterlace2(pixels, width) {
      var newPixels = new Array(pixels.length);
      var rows = pixels.length / width;
      var cpRow = function cpRow2(toRow2, fromRow2) {
        var fromPixels = pixels.slice(fromRow2 * width, (fromRow2 + 1) * width);
        newPixels.splice.apply(newPixels, [toRow2 * width, width].concat(fromPixels));
      };
      var offsets = [0, 4, 2, 1];
      var steps = [8, 8, 4, 2];
      var fromRow = 0;
      for (var pass = 0; pass < 4; pass++) {
        for (var toRow = offsets[pass]; toRow < rows; toRow += steps[pass]) {
          cpRow(toRow, fromRow);
          fromRow++;
        }
      }
      return newPixels;
    };
    exports.deinterlace = deinterlace;
  }
});

// node_modules/gifuct-js/lib/lzw.js
var require_lzw = __commonJS({
  "node_modules/gifuct-js/lib/lzw.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.lzw = void 0;
    var lzw = function lzw2(minCodeSize, data, pixelCount) {
      var MAX_STACK_SIZE = 4096;
      var nullCode = -1;
      var npix = pixelCount;
      var available, clear, code_mask, code_size, end_of_information, in_code, old_code, bits, code, i, datum, data_size, first, top, bi, pi;
      var dstPixels = new Array(pixelCount);
      var prefix = new Array(MAX_STACK_SIZE);
      var suffix = new Array(MAX_STACK_SIZE);
      var pixelStack = new Array(MAX_STACK_SIZE + 1);
      data_size = minCodeSize;
      clear = 1 << data_size;
      end_of_information = clear + 1;
      available = clear + 2;
      old_code = nullCode;
      code_size = data_size + 1;
      code_mask = (1 << code_size) - 1;
      for (code = 0; code < clear; code++) {
        prefix[code] = 0;
        suffix[code] = code;
      }
      var datum, bits, count, first, top, pi, bi;
      datum = bits = count = first = top = pi = bi = 0;
      for (i = 0; i < npix; ) {
        if (top === 0) {
          if (bits < code_size) {
            datum += data[bi] << bits;
            bits += 8;
            bi++;
            continue;
          }
          code = datum & code_mask;
          datum >>= code_size;
          bits -= code_size;
          if (code > available || code == end_of_information) {
            break;
          }
          if (code == clear) {
            code_size = data_size + 1;
            code_mask = (1 << code_size) - 1;
            available = clear + 2;
            old_code = nullCode;
            continue;
          }
          if (old_code == nullCode) {
            pixelStack[top++] = suffix[code];
            old_code = code;
            first = code;
            continue;
          }
          in_code = code;
          if (code == available) {
            pixelStack[top++] = first;
            code = old_code;
          }
          while (code > clear) {
            pixelStack[top++] = suffix[code];
            code = prefix[code];
          }
          first = suffix[code] & 255;
          pixelStack[top++] = first;
          if (available < MAX_STACK_SIZE) {
            prefix[available] = old_code;
            suffix[available] = first;
            available++;
            if ((available & code_mask) === 0 && available < MAX_STACK_SIZE) {
              code_size++;
              code_mask += available;
            }
          }
          old_code = in_code;
        }
        top--;
        dstPixels[pi++] = pixelStack[top];
        i++;
      }
      for (i = pi; i < npix; i++) {
        dstPixels[i] = 0;
      }
      return dstPixels;
    };
    exports.lzw = lzw;
  }
});

// node_modules/gifuct-js/lib/index.js
var require_lib2 = __commonJS({
  "node_modules/gifuct-js/lib/index.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", {
      value: true
    });
    exports.decompressFrames = exports.decompressFrame = exports.parseGIF = void 0;
    var _gif = _interopRequireDefault(require_gif());
    var _jsBinarySchemaParser = require_lib();
    var _uint = require_uint8();
    var _deinterlace = require_deinterlace();
    var _lzw = require_lzw();
    function _interopRequireDefault(obj) {
      return obj && obj.__esModule ? obj : { "default": obj };
    }
    var parseGIF2 = function parseGIF3(arrayBuffer) {
      var byteData = new Uint8Array(arrayBuffer);
      return (0, _jsBinarySchemaParser.parse)((0, _uint.buildStream)(byteData), _gif["default"]);
    };
    exports.parseGIF = parseGIF2;
    var generatePatch = function generatePatch2(image) {
      var totalPixels = image.pixels.length;
      var patchData = new Uint8ClampedArray(totalPixels * 4);
      for (var i = 0; i < totalPixels; i++) {
        var pos = i * 4;
        var colorIndex = image.pixels[i];
        var color = image.colorTable[colorIndex] || [0, 0, 0];
        patchData[pos] = color[0];
        patchData[pos + 1] = color[1];
        patchData[pos + 2] = color[2];
        patchData[pos + 3] = colorIndex !== image.transparentIndex ? 255 : 0;
      }
      return patchData;
    };
    var decompressFrame = function decompressFrame2(frame, gct, buildImagePatch) {
      if (!frame.image) {
        console.warn("gif frame does not have associated image.");
        return;
      }
      var image = frame.image;
      var totalPixels = image.descriptor.width * image.descriptor.height;
      var pixels = (0, _lzw.lzw)(image.data.minCodeSize, image.data.blocks, totalPixels);
      if (image.descriptor.lct.interlaced) {
        pixels = (0, _deinterlace.deinterlace)(pixels, image.descriptor.width);
      }
      var resultImage = {
        pixels,
        dims: {
          top: frame.image.descriptor.top,
          left: frame.image.descriptor.left,
          width: frame.image.descriptor.width,
          height: frame.image.descriptor.height
        }
      };
      if (image.descriptor.lct && image.descriptor.lct.exists) {
        resultImage.colorTable = image.lct;
      } else {
        resultImage.colorTable = gct;
      }
      if (frame.gce) {
        resultImage.delay = (frame.gce.delay || 10) * 10;
        resultImage.disposalType = frame.gce.extras.disposal;
        if (frame.gce.extras.transparentColorGiven) {
          resultImage.transparentIndex = frame.gce.transparentColorIndex;
        }
      }
      if (buildImagePatch) {
        resultImage.patch = generatePatch(resultImage);
      }
      return resultImage;
    };
    exports.decompressFrame = decompressFrame;
    var decompressFrames2 = function decompressFrames3(parsedGif, buildImagePatches) {
      return parsedGif.frames.filter(function(f) {
        return f.image;
      }).map(function(f) {
        return decompressFrame(f, parsedGif.gct, buildImagePatches);
      });
    };
    exports.decompressFrames = decompressFrames2;
  }
});

// src.mjs
var import_gifuct_js = __toESM(require_lib2(), 1);
var $ = (s) => document.querySelector(s);
var defaults = [["fullhouse", 960, 2080], ["Leading", 960, 2080], ["150H", 960, 450], ["320H", 960, 990], ["in-read_basic", 800, 1200], ["in-read_FS", 960, 2080], ["PC_Billboard", 970, 250], ["PC_Native", 800, 450]].map(([name, w, h], i) => ({ id: "p" + i, name, w, h, mask: i < 6 ? "assets/" + name + ".png" : null }));
var placements = defaults;
var cards = [];
var loading = false;
var editing = null;
var dbp = new Promise((resolve, reject) => {
  let r = indexedDB.open("creative-check", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("settings");
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
async function dbRead() {
  const db = await dbp;
  return new Promise((res, rej) => {
    let r = db.transaction("settings").objectStore("settings").get("placements");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function persist() {
  const db = await dbp;
  await new Promise((res, rej) => {
    let t = db.transaction("settings", "readwrite");
    t.objectStore("settings").put(placements, "placements");
    t.oncomplete = res;
    t.onerror = () => rej(t.error);
  });
}
function toast(s) {
  const host = $("#dialog").open ? $("#dialog") : document.body;
  host.append($("#toast"));
  $("#toast").textContent = s;
  $("#toast").style.display = "block";
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $("#toast").style.display = "none", 5e3);
}
var imgLoad = (src) => new Promise((res, rej) => {
  let i = new Image();
  i.onload = () => res(i);
  i.onerror = () => rej(Error("\u5716\u7247\u7121\u6CD5\u8B80\u53D6"));
  i.src = src;
});
var dataURL = (file) => new Promise((res, rej) => {
  let r = new FileReader();
  r.onload = () => res(r.result);
  r.onerror = () => rej(r.error);
  r.readAsDataURL(file);
});
function current(c) {
  return placements.find((p) => p.id === c?.placementId);
}
function sameRatio(c, p) {
  return c.w * p.h === c.h * p.w;
}
function matchRank(c, p) {
  if (c.w === p.w && c.h === p.h) return 0;
  if (sameRatio(c, p)) return 1;
  if (Math.abs(c.w - p.w) <= 2 && Math.abs(c.h - p.h) <= 2) return 2;
  return 3;
}
function eligible(c) {
  return placements.filter((p) => matchRank(c, p) < 3).sort((a, b) => matchRank(c, a) - matchRank(c, b) || Math.abs(c.w - a.w) + Math.abs(c.h - a.h) - (Math.abs(c.w - b.w) + Math.abs(c.h - b.h)));
}
function matchPlacement(c) {
  const matches = eligible(c);
  if (!matches.length) return null;
  const pool = matches.filter((p) => matchRank(c, p) === matchRank(c, matches[0]));
  return (pool.find((p) => p.name.toLowerCase() === "fullhouse") || pool[0]).id;
}
function cardMenu(c) {
  const matches = eligible(c);
  if (!matches.some((p) => p.id === c.placementId)) c.placementId = matchPlacement(c);
  c.placementSelect.replaceChildren(...matches.length ? matches.map((p) => new Option(`${p.name} \xB7 ${p.w} \xD7 ${p.h}${p.w === c.w && p.h === c.h ? "" : sameRatio(c, p) ? "\uFF08\u26A0 \u7B49\u6BD4\u4F8B\uFF09" : "\uFF08\u26A0 \u63A5\u8FD1\u5C3A\u5BF8\uFF09"}`, p.id)) : [new Option("\u7121\u76F8\u540C\u3001\u7B49\u6BD4\u4F8B\u6216\u63A5\u8FD1\u5C3A\u5BF8\u7684\u7248\u4F4D", "")]);
  c.placementSelect.value = c.placementId || "";
  c.placementSelect.disabled = !matches.length;
}
function menus() {
  for (const c of cards) cardMenu(c);
  update();
}
function update() {
  for (const c of cards) apply(c);
  $("#count").textContent = cards.length;
  $("#empty").hidden = cards.length > 0;
}
async function apply(c) {
  let p = current(c), rev = ++c.rev;
  c.detail.textContent = `${c.w} \xD7 ${c.h} px \xB7 ${c.file.type.split("/")[1].toUpperCase()}`;
  c.standard.textContent = p ? `\u6A19\u6E96\u5C3A\u5BF8\uFF1A${p.w} \xD7 ${p.h} px` : "";
  if (!p) {
    c.status.className = "badge bad";
    c.status.textContent = "\u672A\u627E\u5230\u76F8\u540C\u3001\u7B49\u6BD4\u4F8B\u6216\u63A5\u8FD1\u5C3A\u5BF8\u7684\u7248\u4F4D";
    c.warning.textContent = "\u8ACB\u81F3\u7248\u4F4D\u8A2D\u5B9A\u65B0\u589E\u5C0D\u61C9\u7248\u4F4D\uFF0C\u6216\u78BA\u8A8D\u7D20\u6750\u5C3A\u5BF8\u3002";
    c.save.disabled = true;
    c.maskImg.hidden = true;
    c.mask = null;
    return;
  }
  let good = c.w === p.w && c.h === p.h, proportional = !good && sameRatio(c, p);
  c.status.className = "badge" + (good ? "" : proportional ? " proportional" : " bad");
  c.status.textContent = good ? "\u2713 \u5C3A\u5BF8\u7B26\u5408" : proportional ? "\u26A0 \u7B49\u6BD4\u4F8B\u7B26\u5408\uFF08\u50CF\u7D20\u5C3A\u5BF8\u4E0D\u540C\uFF09" : `\u26A0 \u5C3A\u5BF8\u4E0D\u7B26 \xB7 \u5BEC ${signed(c.w - p.w)} px / \u9AD8 ${signed(c.h - p.h)} px`;
  c.detail.textContent = `${c.w} \xD7 ${c.h} px \xB7 ${c.file.type.split("/")[1].toUpperCase()}`;
  c.save.disabled = true;
  c.maskImg.hidden = true;
  c.mask = null;
  c.warning.textContent = (proportional ? `\u7D20\u6750 ${c.w} \xD7 ${c.h} px\uFF0C\u6A19\u6E96 ${p.w} \xD7 ${p.h} px\uFF1B\u7B49\u6BD4\u4F8B\u7B26\u5408\uFF0C\u906E\u7F69\u4F9D\u7D20\u6750\u5C3A\u5BF8\u7E2E\u653E\u3002` : "") + (p.mask ? good || proportional ? "" : "\u5C3A\u5BF8\u4E0D\u7B26\uFF0C\u906E\u7F69\u4EE5\u539F\u5716\u6BD4\u4F8B\u7E2E\u653E\uFF0C\u50C5\u4F9B\u53C3\u8003\u3002" : "\u5C1A\u672A\u8A2D\u5B9A\u906E\u7F69\uFF0C\u66AB\u7121\u6CD5\u5132\u5B58\u5408\u6210\u5716\u3002");
  if (p.mask) try {
    let image = await imgLoad(p.mask);
    if (rev !== c.rev || !cards.includes(c)) return;
    if (image.naturalWidth !== p.w || image.naturalHeight !== p.h) throw Error("\u906E\u7F69\u5C3A\u5BF8\u8207\u7248\u4F4D\u4E0D\u7B26");
    c.mask = image;
    c.maskImg.src = p.mask;
    c.maskImg.hidden = !$("#overlay").checked;
    c.maskImg.style.opacity = $("#opacity").value;
    c.save.disabled = false;
  } catch (e) {
    if (rev === c.rev) c.warning.textContent = "\u906E\u7F69\u7121\u6CD5\u4F7F\u7528\uFF1A" + e.message;
  }
}
function signed(n) {
  return n > 0 ? "+" + n : String(n);
}
function paint(c, n) {
  c.index = n;
  c.ctx.putImageData(c.frames[n].image, 0, 0);
  if (c.slider) {
    c.slider.value = n;
    c.frameLabel.textContent = `${n + 1} / ${c.frames.length}`;
  }
}
function play(c) {
  if (!c.playing) return;
  c.timer = setTimeout(() => {
    paint(c, (c.index + 1) % c.frames.length);
    play(c);
  }, Math.max(20, c.frames[c.index].delay || 100));
}
function pause(c) {
  c.playing = false;
  clearTimeout(c.timer);
  if (c.playButton) c.playButton.textContent = "\u25B6";
}
async function decodeGIF(buffer) {
  let gif = (0, import_gifuct_js.parseGIF)(buffer), w = gif.lsd.width, h = gif.lsd.height;
  if (!w || !h || w * h > 25e6) throw Error("GIF \u756B\u5E03\u904E\u5927");
  let frames = (0, import_gifuct_js.decompressFrames)(gif, true);
  if (frames.length * w * h > 1e8) throw Error("GIF \u756B\u683C\u7E3D\u91CF\u904E\u5927\uFF0C\u8ACB\u7E2E\u77ED\u52D5\u756B\u5F8C\u518D\u8A66");
  if (!frames.length) throw Error("GIF \u6C92\u6709\u53EF\u8B80\u53D6\u756B\u683C");
  let canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  let ctx = canvas.getContext("2d"), patch = document.createElement("canvas"), previous = null, prev = null, result = [];
  for (let f of frames) {
    if (prev?.disposalType === 2) ctx.clearRect(prev.dims.left, prev.dims.top, prev.dims.width, prev.dims.height);
    else if (prev?.disposalType === 3 && previous) ctx.putImageData(previous, 0, 0);
    previous = f.disposalType === 3 ? ctx.getImageData(0, 0, w, h) : null;
    patch.width = f.dims.width;
    patch.height = f.dims.height;
    patch.getContext("2d").putImageData(new ImageData(f.patch, f.dims.width, f.dims.height), 0, 0);
    ctx.drawImage(patch, f.dims.left, f.dims.top);
    result.push({ image: ctx.getImageData(0, 0, w, h), delay: f.delay });
    prev = f;
  }
  return { w, h, frames: result };
}
async function add(file) {
  if (!["image/jpeg", "image/png", "image/gif"].includes(file.type)) throw Error("\u50C5\u652F\u63F4 JPG\u3001PNG\u3001GIF");
  if (file.size > 30 * 1024 * 1024) throw Error("\u6A94\u6848\u8D85\u904E 30 MB");
  let c = { file, index: 0, frames: [], rev: 0 };
  if (file.type === "image/gif") Object.assign(c, await decodeGIF(await file.arrayBuffer()));
  else {
    let url = URL.createObjectURL(file);
    try {
      let image = await imgLoad(url);
      c.w = image.naturalWidth;
      c.h = image.naturalHeight;
      if (c.w * c.h > 4e7) throw Error("\u5716\u7247\u50CF\u7D20\u904E\u5927");
      let cv = document.createElement("canvas");
      cv.width = c.w;
      cv.height = c.h;
      let cx = cv.getContext("2d");
      cx.drawImage(image, 0, 0);
      c.frames = [{ image: cx.getImageData(0, 0, c.w, c.h) }];
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  let el = document.createElement("article");
  el.className = "card";
  el.innerHTML = '<div class="preview"><div class="stage"><canvas></canvas><img alt="\u7248\u4F4D\u906E\u7F69"></div></div><div class="info"><div class="filename"></div><label class="card-placement">\u7248\u4F4D\uFF0F\u906E\u7F69<select></select></label><p class="standard"></p><div class="badge"></div><p class="detail"></p><p class="warning"></p><div class="controls"></div><button class="primary save">\u2193 \u5132\u5B58\u5408\u6210 PNG</button></div>';
  c.el = el;
  c.canvas = el.querySelector("canvas");
  c.canvas.width = c.w;
  c.canvas.height = c.h;
  c.ctx = c.canvas.getContext("2d");
  c.maskImg = el.querySelector("img");
  c.status = el.querySelector(".badge");
  c.detail = el.querySelector(".detail");
  c.warning = el.querySelector(".warning");
  c.save = el.querySelector(".save");
  c.standard = el.querySelector(".standard");
  c.placementSelect = el.querySelector("select");
  c.placementId = matchPlacement(c);
  cardMenu(c);
  c.placementSelect.onchange = () => {
    c.placementId = c.placementSelect.value || null;
    return apply(c);
  };
  el.querySelector(".filename").textContent = file.name;
  if (c.frames.length > 1) {
    let ctrl = el.querySelector(".controls");
    ctrl.className = "gifcontrols";
    c.playButton = document.createElement("button");
    c.playButton.textContent = "\u2161";
    c.playButton.setAttribute("aria-label", "\u64AD\u653E\u6216\u66AB\u505C\u52D5\u756B");
    c.slider = document.createElement("input");
    Object.assign(c.slider, { type: "range", min: 0, max: c.frames.length - 1, value: 0 });
    c.slider.setAttribute("aria-label", "\u9078\u64C7 GIF \u756B\u683C");
    c.frameLabel = document.createElement("small");
    ctrl.append(c.playButton, c.slider, c.frameLabel);
    c.playButton.onclick = () => {
      if (c.playing) pause(c);
      else {
        c.playing = true;
        c.playButton.textContent = "\u2161";
        play(c);
      }
    };
    c.slider.oninput = () => {
      pause(c);
      paint(c, +c.slider.value);
    };
    c.playing = true;
    play(c);
  }
  paint(c, 0);
  c.save.onclick = () => save(c);
  cards.push(c);
  $("#cards").append(el);
  update();
}
async function upload(files) {
  if (loading) {
    toast("\u7D20\u6750\u8655\u7406\u4E2D\uFF0C\u8ACB\u7A0D\u5019");
    return;
  }
  loading = true;
  $("#drop strong").textContent = "\u6B63\u5728\u8B80\u53D6\u7D20\u6750\u2026";
  for (let f of files) try {
    await add(f);
  } catch (e) {
    toast(`${f.name}\uFF1A${e.message}`);
  }
  loading = false;
  $("#drop strong").textContent = "\u5C07\u7D20\u6750\u62D6\u5230\u9019\u88E1";
  $("#files").value = "";
}
function download(blob, name) {
  let url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 6e4);
}
function save(c) {
  if (!c.mask) return;
  pause(c);
  let p = current(c);
  if (!p) return;
  let canvas = document.createElement("canvas");
  canvas.width = c.w;
  canvas.height = c.h;
  let ctx = canvas.getContext("2d");
  ctx.drawImage(c.canvas, 0, 0);
  ctx.globalAlpha = +$("#opacity").value;
  ctx.drawImage(c.mask, 0, 0, c.w, c.h);
  canvas.toBlob((blob) => {
    if (blob) download(blob, c.file.name.replace(/\.[^.]+$/, "") + "_" + p.name.replace(/[\\/:*?"<>|]/g, "_") + (c.frames.length > 1 ? `_frame-${c.index + 1}` : "") + "_overlay.png");
    else toast("\u5132\u5B58\u5931\u6557");
  }, "image/png");
}
$("#files").onchange = (e) => upload([...e.target.files]);
var drop = $("#drop");
drop.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add("drag");
};
drop.ondragleave = () => drop.classList.remove("drag");
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove("drag");
  upload([...e.dataTransfer.files]);
};
drop.onkeydown = (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    $("#files").click();
  }
};
$("#overlay").onchange = () => cards.forEach((c) => c.maskImg.hidden = !$("#overlay").checked || !c.mask);
$("#opacity").oninput = () => cards.forEach((c) => c.maskImg.style.opacity = $("#opacity").value);
$("#clear").onclick = () => {
  cards.forEach(pause);
  cards = [];
  $("#cards").replaceChildren();
  update();
};
function editor(id) {
  editing = placements.find((p) => p.id === id);
  $("#name").value = editing?.name || "";
  $("#width").value = editing?.w || "";
  $("#height").value = editing?.h || "";
  $("#mask").value = "";
  $("#maskStatus").textContent = editing?.mask ? "\u5DF2\u6709\u906E\u7F69\uFF1B\u672A\u9078\u65B0\u6A94\u6848\u6703\u4FDD\u7559\u539F\u906E\u7F69\u3002" : "\u5C1A\u672A\u8A2D\u5B9A\u906E\u7F69\uFF0C\u53EF\u4E4B\u5F8C\u88DC\u4E0A\u3002";
  $("#delete").disabled = !editing;
  $("#savePlacement").textContent = editing ? "\u5132\u5B58\u4FEE\u6539" : "\u65B0\u589E\u7248\u4F4D";
  previewMask(editing?.mask || null);
}
var previewRevision = 0;
async function previewMask(src) {
  const revision = ++previewRevision, img = $("#maskPreview");
  img.hidden = !src;
  $("#maskPreviewEmpty").hidden = !!src;
  $("#maskPreviewCaption").textContent = src ? "\u8B80\u53D6\u906E\u7F69\u2026" : "\u5C1A\u672A\u8A2D\u5B9A PNG \u906E\u7F69";
  if (!src) {
    img.removeAttribute("src");
    return;
  }
  img.src = src;
  try {
    const image = await imgLoad(src);
    if (revision !== previewRevision) return;
    const width = +$("#width").value, height = +$("#height").value;
    $("#maskPreviewCaption").textContent = `PNG\uFF1A${image.naturalWidth} \xD7 ${image.naturalHeight} px` + (image.naturalWidth !== width || image.naturalHeight !== height ? " \xB7 \u26A0 \u8207\u7248\u4F4D\u5C3A\u5BF8\u4E0D\u7B26" : "");
  } catch (e) {
    if (revision !== previewRevision) return;
    img.hidden = true;
    $("#maskPreviewCaption").textContent = "\u906E\u7F69\u7121\u6CD5\u8F09\u5165\uFF0C\u8ACB\u91CD\u65B0\u4E0A\u50B3 PNG";
  }
}
function editMenu(id) {
  $("#editSelect").replaceChildren(new Option("\u8ACB\u9078\u64C7\u65E2\u6709\u7248\u4F4D", ""), ...placements.map((p) => new Option(p.name, p.id)));
  $("#editSelect").value = placements.some((p) => p.id === id) ? id : "";
  editor($("#editSelect").value);
}
$("#addPlacement").onclick = () => {
  editMenu();
  $("#name").focus();
};
$("#mask").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) {
    previewMask(editing?.mask || null);
    return;
  }
  try {
    if (f.type !== "image/png") throw Error("\u906E\u7F69\u8ACB\u4F7F\u7528 PNG");
    await previewMask(await dataURL(f));
  } catch (e2) {
    toast(e2.message);
  }
};
$("#settings").onclick = () => {
  editMenu(placements[0]?.id);
  $("#dialog").showModal();
};
$("#close").onclick = () => $("#dialog").close();
$("#editSelect").onchange = (e) => editor(e.target.value);
$("#edit").onsubmit = async (e) => {
  e.preventDefault();
  let w = +$("#width").value, h = +$("#height").value, name = $("#name").value.trim();
  if (!name || !Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1 || w > 2e4 || h > 2e4) return toast("\u8ACB\u8F38\u5165\u6709\u6548\u540D\u7A31\u53CA\u6574\u6578\u5C3A\u5BF8");
  let mask = editing?.mask || null, wasNew = !editing;
  try {
    let f = $("#mask").files[0];
    if (f) {
      if (f.type !== "image/png") throw Error("\u906E\u7F69\u8ACB\u4F7F\u7528 PNG");
      mask = await dataURL(f);
    }
    if (mask) {
      let im = await imgLoad(mask);
      if (im.naturalWidth !== w || im.naturalHeight !== h) throw Error(`\u906E\u7F69\u70BA ${im.naturalWidth} \xD7 ${im.naturalHeight}\uFF0C\u8207\u7248\u4F4D\u5C3A\u5BF8\u4E0D\u7B26`);
    }
    let item = { id: editing?.id || crypto.randomUUID(), name, w, h, mask }, old = placements;
    placements = editing ? placements.map((p) => p.id === editing.id ? item : p) : [...placements, item];
    try {
      await persist();
    } catch (e2) {
      placements = old;
      throw e2;
    }
    menus(item.id);
    editMenu(item.id);
    toast(wasNew ? `\u65B0\u589E ${name} \u7248\u4F4D\u6210\u529F` : `\u5DF2\u66F4\u65B0 ${name} \u7248\u4F4D`);
  } catch (e2) {
    toast(e2.message);
  }
};
$("#delete").onclick = async () => {
  if (!editing || !confirm("\u78BA\u5B9A\u522A\u9664\u6B64\u7248\u4F4D\uFF1F")) return;
  let old = placements;
  placements = placements.filter((p) => p.id !== editing.id);
  try {
    await persist();
    menus();
    editMenu();
    toast("\u5DF2\u522A\u9664");
  } catch (e) {
    placements = old;
    toast("\u7121\u6CD5\u5132\u5B58\u8A2D\u5B9A");
  }
};
$("#backup").onclick = async () => {
  try {
    let data = await Promise.all(placements.map(async (p) => ({ ...p, mask: p.mask && !p.mask.startsWith("data:") ? await dataURL(await (await fetch(p.mask)).blob()) : p.mask })));
    download(new Blob([JSON.stringify({ version: 1, placements: data })], { type: "application/json" }), "creative-check-backup.json");
  } catch (e) {
    toast("\u5099\u4EFD\u5931\u6557\uFF1A" + e.message);
  }
};
$("#restore").onchange = async (e) => {
  try {
    let f = e.target.files[0];
    if (!f) return;
    if (f.size > 50 * 1024 * 1024) throw Error("\u5099\u4EFD\u6A94\u904E\u5927");
    let data = JSON.parse(await f.text());
    if (data.version !== 1 || !Array.isArray(data.placements) || data.placements.length > 100) throw Error("\u5099\u4EFD\u683C\u5F0F\u4E0D\u6B63\u78BA");
    let ids = /* @__PURE__ */ new Set();
    for (let p of data.placements) {
      if (typeof p.id !== "string" || ids.has(p.id) || typeof p.name !== "string" || !p.name.trim() || !Number.isInteger(p.w) || !Number.isInteger(p.h) || p.w < 1 || p.h < 1 || p.w > 2e4 || p.h > 2e4) throw Error("\u7248\u4F4D\u8CC7\u6599\u4E0D\u6B63\u78BA");
      ids.add(p.id);
      if (p.mask) {
        if (typeof p.mask !== "string" || !p.mask.startsWith("data:image/png;base64,")) throw Error("\u906E\u7F69\u683C\u5F0F\u4E0D\u6B63\u78BA");
        let im = await imgLoad(p.mask);
        if (im.naturalWidth !== p.w || im.naturalHeight !== p.h) throw Error("\u5099\u4EFD\u906E\u7F69\u5C3A\u5BF8\u4E0D\u7B26");
      }
    }
    if (!confirm("\u532F\u5165\u6703\u53D6\u4EE3\u76EE\u524D\u6240\u6709\u7248\u4F4D\u8A2D\u5B9A\uFF0C\u78BA\u5B9A\u7E7C\u7E8C\uFF1F")) return;
    let old = placements;
    placements = data.placements;
    try {
      await persist();
    } catch (e2) {
      placements = old;
      throw e2;
    }
    menus();
    editMenu(placements[0]?.id);
    toast("\u8A2D\u5B9A\u5DF2\u532F\u5165");
  } catch (e2) {
    toast("\u532F\u5165\u5931\u6557\uFF1A" + e2.message);
  } finally {
    e.target.value = "";
  }
};
try {
  placements = await dbRead() || defaults;
} catch (e) {
  toast("\u7121\u6CD5\u8B80\u53D6\u700F\u89BD\u5668\u5132\u5B58\u7A7A\u9593\uFF0C\u8A2D\u5B9A\u5C07\u7121\u6CD5\u4FDD\u7559");
}
menus();
