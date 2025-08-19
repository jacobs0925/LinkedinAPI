"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SafeDataLoader = exports.SafeLoaderError = void 0;
exports.getQueryFromResponse = getQueryFromResponse;
const jsdom_1 = require("jsdom");
class SafeLoaderError extends Error {
    constructor(message) {
        super(message);
        this.name = "SafeLoaderError"; // Set a custom name for your error
    }
}
exports.SafeLoaderError = SafeLoaderError;
class SafeDataLoader {
    constructor(data, obj) {
        this.data = data;
        this.obj = obj;
    }
    addDetail(field, classVar, required = false) {
        if (this.data.hasOwnProperty(field) && this.obj.hasOwnProperty(classVar)) {
            this.obj[classVar] = this.data[field];
            return;
        }
        if (!required) {
            return;
        }
        if (!this.data.hasOwnProperty(field)) {
            throw new SafeLoaderError(`Field ${field} not found in data`);
        }
        else {
            throw new SafeLoaderError(`classVar ${classVar} not found in object class`);
        }
    }
}
exports.SafeDataLoader = SafeDataLoader;
function getQueryFromResponse(response, identifierString) {
    const dom = new jsdom_1.JSDOM(response.data);
    const document = dom.window.document;
    const codeElement = Array.from(document.querySelectorAll('code')).find(el => {
        const content = el.textContent;
        return content && content.includes(identifierString) && content.includes('"method":"GET"');
    });
    let req = "";
    if (codeElement) {
        req = JSON.parse(codeElement.textContent || '{}').request;
    }
    else {
    }
    return req;
}
