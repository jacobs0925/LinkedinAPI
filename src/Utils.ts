import { JSDOM } from 'jsdom';

export class SafeLoaderError extends Error
{
    constructor(message: string) {
        super(message);
        this.name = "SafeLoaderError"; // Set a custom name for your error
    }
}

export class SafeDataLoader {
    private data: any;
    private obj: any;

    constructor(data: any, obj: any) {
        this.data = data;
        this.obj = obj;
    }

    addDetail(field: string, classVar: string, required: boolean = false): void {
        if (this.data.hasOwnProperty(field) && this.obj.hasOwnProperty(classVar)) {
            this.obj[classVar] = this.data[field];
            return
        }

        if (!required)
        {
            return
        }

        if (!this.data.hasOwnProperty(field))
        {
            throw new SafeLoaderError(`Field ${field} not found in data`)
        }
        else
        {
            throw new SafeLoaderError(`classVar ${classVar} not found in object class`)
        }
    }
}

export function getQueryFromResponse(response: any, identifierString: string): string
{
    const dom = new JSDOM(response.data);
    const document = dom.window.document;

    const codeElement = Array.from(document.querySelectorAll('code')).find(el => {
        const content = el.textContent;
        return content && content.includes(identifierString) && content.includes('"method":"GET"');
    });

    let req = ""
    if (codeElement) {
        req = JSON.parse(codeElement.textContent || '{}').request;
    } else {
    }
    
    return req
}