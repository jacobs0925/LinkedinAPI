"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Client = void 0;
const axios_1 = __importDefault(require("axios"));
const qs_1 = __importDefault(require("qs"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const JobListing_1 = require("./JobListing");
const Utils_1 = require("./Utils");
const Company_1 = require("./Company");
class Client {
    constructor(email, password) {
        this.cookieHeader = "";
        this.csrftoken = "";
        this.cookies = new Map();
        this.AUTH_REQUEST_HEADERS = {
            "X-Li-User-Agent": "LIAuthLibrary:0.0.3 com.linkedin.android:4.1.881 Asus_ASUS_Z01QD:android_9",
            "User-Agent": "ANDROID OS",
            "X-User-Language": "en",
            "X-User-Locale": "en_US",
            "Accept-Language": "en-us",
        };
        this.baseUrl = "https://www.linkedin.com";
        this.email = email;
        this.password = password;
        this.cookieCacheFile = path_1.default.join(__dirname, 'cookie_cache.json');
    }
    static create(email, password) {
        return __awaiter(this, void 0, void 0, function* () {
            const client = new Client(email, password);
            yield client.initialize();
            return client;
        });
    }
    initialize() {
        return __awaiter(this, void 0, void 0, function* () {
            if (this.loadCachedCookies()) {
                console.log("Loaded cached cookies. Client is ready.");
            }
            else {
                try {
                    yield this.getBasicCookies();
                    yield this.authenticate();
                    console.log("Client initialization complete.");
                }
                catch (error) {
                    console.error("Error during initialization:", error.message);
                    throw error;
                }
            }
        });
    }
    setCookiesFromArray(cookies) {
        cookies.forEach(cookie => {
            const keyValuePair = cookie.split(';')[0];
            const separatorIndex = keyValuePair.indexOf('=');
            if (separatorIndex > -1) {
                const key = keyValuePair.slice(0, separatorIndex).trim();
                const value = keyValuePair.slice(separatorIndex + 1).trim();
                if (key && value) {
                    this.cookies.set(key, value);
                }
            }
        });
        let cookieHeader = Array.from(this.cookies.entries())
            .map(([key, value]) => `${key}=${value}`)
            .join('; ');
        this.cookieHeader = cookieHeader.replace(/"/g, '');
        let tempcsrftoken = this.cookies.get('JSESSIONID');
        this.csrftoken = tempcsrftoken.replace(/"/g, '');
        this.saveCookiesToCache();
    }
    saveCookiesToCache() {
        const cookieObject = Object.fromEntries(this.cookies);
        fs_1.default.writeFileSync(this.cookieCacheFile, JSON.stringify(cookieObject, null, 2));
    }
    loadCachedCookies() {
        try {
            if (fs_1.default.existsSync(this.cookieCacheFile)) {
                const cookieData = fs_1.default.readFileSync(this.cookieCacheFile, 'utf8');
                const cookieObject = JSON.parse(cookieData);
                this.cookies = new Map(Object.entries(cookieObject));
                let cookieHeader = Array.from(this.cookies.entries())
                    .map(([key, value]) => `${key}=${value}`)
                    .join('; ');
                this.cookieHeader = cookieHeader.replace(/"/g, '');
                let tempcsrftoken = this.cookies.get('JSESSIONID');
                this.csrftoken = tempcsrftoken.replace(/"/g, '');
                return true;
            }
        }
        catch (error) {
            console.error("Error loading cached cookies:", error);
        }
        return false;
    }
    authenticate() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const payload = {
                    "session_key": this.email,
                    "session_password": this.password,
                    "JSESSIONID": this.csrftoken
                };
                const headers = Object.assign(Object.assign({}, this.AUTH_REQUEST_HEADERS), { "Cookie": this.cookieHeader, "csrf-token": this.csrftoken });
                const response = yield axios_1.default.post(this.baseUrl + `/uas/authenticate`, qs_1.default.stringify(payload, { encode: false }), {
                    headers: headers
                });
                const cookies = response.headers['set-cookie'];
                this.setCookiesFromArray(cookies);
            }
            catch (error) {
                console.error('Failed to authorize:', error);
            }
        });
    }
    getBasicCookies() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const response = yield axios_1.default.get(this.baseUrl + `/uas/authenticate`, {
                    headers: this.AUTH_REQUEST_HEADERS,
                    timeout: 5000
                });
                const cookies = response.headers['set-cookie'];
                this.setCookiesFromArray(cookies);
            }
            catch (error) {
                console.error('Failed to authorize:', error);
            }
        });
    }
    searchCompanies(keywords, options) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            const keywordString = keywords.join(' ');
            let queryParams = new URLSearchParams();
            queryParams.append('keywords', encodeURIComponent(keywordString));
            if (options.locations && options.locations.length > 0) {
                queryParams.append('companyHqGeo', '%5B' + options.locations.join('%2C') + '%5D');
            }
            if (options.hasJobs !== undefined && options.hasJobs) {
                queryParams.append('hasJobs', '%5B1%5D');
            }
            if (options.firstConnections !== undefined && options.firstConnections) {
                queryParams.append('network', '%5BF%5D');
            }
            if (options.companySize !== undefined && options.companySize >= 1) {
                const sizeRanges = [
                    { letter: "B", min: 1, max: 10 }, // 1-10
                    { letter: "C", min: 11, max: 50 }, // 11-50
                    { letter: "D", min: 51, max: 200 }, // 51-200
                    { letter: "E", min: 201, max: 500 }, // 201-500
                    { letter: "F", min: 501, max: 1000 }, // 501-1000
                    { letter: "G", min: 1001, max: 5000 }, // 1001-5000
                    { letter: "H", min: 5001, max: 10000 }, // 5001-10000
                    { letter: "I", min: 10001, max: Infinity } // 10001+
                ];
                const companySizeLetter = (_a = sizeRanges.find(range => options.companySize >= range.min && options.companySize <= range.max)) === null || _a === void 0 ? void 0 : _a.letter;
                queryParams.append('companySize', '%5B' + companySizeLetter + '%5D');
            }
            if (options.industries !== undefined && options.industries.length >= 1) {
                queryParams.append('industryCompanyVertical', '%5B' + options.industries.join('%2C') + '%5D');
            }
            const headers = Object.assign(Object.assign({}, this.AUTH_REQUEST_HEADERS), { "Cookie": this.cookieHeader, "csrf-token": this.csrftoken });
            const queryUrl = `${this.baseUrl}/search/results/companies/?${queryParams.toString()}`;
            const response = yield axios_1.default.get(queryUrl, { headers: headers });
            let req = (0, Utils_1.getQueryFromResponse)(response, 'flagshipSearchIntent:SEARCH_SRP,queryParameters:List');
            if (options.resultOffset !== undefined) {
                req = req.replace('start:0', `start:${options.resultOffset}`);
            }
            if (options.maxResultCount !== undefined) {
                req = req.replace(',origin:OTHER', `,count:${options.maxResultCount},origin:OTHER`);
            }
            req = req.replace('includeWebMetadata=true', 'includeWebMetadata=false');
            const companyResultResponse = yield axios_1.default.get(`${this.baseUrl}${req}`, { headers: headers });
            let data = (0, Company_1.parseCompanySearchResults)(companyResultResponse.data);
            const jsonData = JSON.stringify(response.data, null, 2); // Convert data to JSON format with pretty printing (2 spaces indentation)
            fs_1.default.writeFile('response.html', jsonData, 'utf8', (err) => {
                if (err) {
                    console.error("An error occurred while writing to the file:", err);
                }
                else {
                    console.log("File has been successfully written.");
                }
            });
        });
    }
    searchJobs(keywords_1) {
        return __awaiter(this, arguments, void 0, function* (keywords, options = {}) {
            const keywordString = keywords.join(' ');
            let queryParams = new URLSearchParams();
            queryParams.append('keywords', encodeURIComponent(keywordString));
            // Job posting age (seconds)
            if (options.ageInSeconds) {
                queryParams.append('f_TPR', `r${options.ageInSeconds}`);
            }
            // Salary requirement
            if (options.salaryLevel && options.salaryLevel >= 1 && options.salaryLevel <= 9) {
                const salaryLevels = [40000, 60000, 80000, 100000, 120000, 140000, 160000, 180000, 200000];
                queryParams.append('f_SB2', salaryLevels[options.salaryLevel - 1].toString());
            }
            // Office location
            if (options.officeLocationType && options.officeLocationType.length > 0) {
                queryParams.append('f_WT', options.officeLocationType.join('%2C'));
            }
            // Is easy apply
            if (options.isEasyApply !== undefined) {
                queryParams.append('f_AL', options.isEasyApply.toString());
            }
            if (options.companies !== undefined) {
                queryParams.append('f_C', options.companies.join('%2C'));
            }
            // Geographic location
            // if (options.location) {
            //     const geoId = await this.getGeoId(options.location);
            //     if (geoId) {
            //         queryParams.append('geoId', geoId);
            //     }
            // }
            // Sort by
            if (options.sortBy) {
                queryParams.append('sortBy', options.sortBy === 'recent' ? 'DD' : 'R');
            }
            // Job type
            if (options.jobType && options.jobType.length > 0) {
                const jobTypeMap = {
                    'full-time': 'F', 'part-time': 'P', 'contract': 'C',
                    'temporary': 'T', 'volunteer': 'V', 'internship': 'I', 'other': 'O'
                };
                const jobTypeCodes = options.jobType.map(type => jobTypeMap[type]).filter(Boolean);
                if (jobTypeCodes.length > 0) {
                    queryParams.append('f_JT', jobTypeCodes.join('%2C'));
                }
            }
            // Job industry
            if (options.jobIndustry && options.jobIndustry.length > 0) {
                queryParams.append('f_I', options.jobIndustry.join('%2C'));
            }
            const queryUrl = `${this.baseUrl}/jobs/search/?${queryParams.toString()}`;
            const headers = Object.assign(Object.assign({}, this.AUTH_REQUEST_HEADERS), { "Cookie": this.cookieHeader, "csrf-token": this.csrftoken });
            try {
                const response = yield axios_1.default.get(queryUrl, { headers: headers });
                let req = (0, Utils_1.getQueryFromResponse)(response, '"request":"/voyager/api/voyagerJobsDashJobCards?');
                if (options.start !== undefined || options.count !== undefined) {
                    const url = new URL(this.baseUrl + req);
                    const searchParams = url.searchParams;
                    if (options.start !== undefined) {
                        searchParams.set('start', options.start.toString());
                    }
                    if (options.count !== undefined) {
                        searchParams.set('count', options.count.toString());
                    }
                    req = url.pathname + url.search;
                }
                // console.log(this.baseUrl + decodeURIComponent(req))
                const actualData = yield axios_1.default.get(this.baseUrl + decodeURIComponent(req), { headers: headers });
                const jobCards = actualData.data.elements.map((element) => {
                    return element.jobCardUnion.jobPostingCard;
                });
                const jobResults = (0, JobListing_1.parseJobCardUnion)(jobCards, this);
                return jobResults;
            }
            catch (error) {
                console.error('Failed to search jobs:', error);
                throw error;
            }
        });
    }
}
exports.Client = Client;
