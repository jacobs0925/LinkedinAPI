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
Object.defineProperty(exports, "__esModule", { value: true });
exports.Company = void 0;
exports.parseCompanySearchResults = parseCompanySearchResults;
const Utils_1 = require("./Utils");
class Company {
    constructor(companyData, client) {
        this.description = "";
        this.staffCount = 0;
        this.companyId = "";
        this.companyName = "";
        this.url = "";
        this.industries = [];
        this.specialities = [];
        this.universalName = "";
        this.client = client;
        this.parseCompanyDetails(companyData);
    }
    // static async getCompanyById(companyId: string): Promise<Company>
    // {
    // }
    generateLogoPhotos(data) {
        const logoPhotos = {};
        data.artifacts.forEach((artifact) => {
            const width = artifact.width;
            logoPhotos[width] = data.rootUrl + artifact.fileIdentifyingUrlPathSegment;
        });
        return logoPhotos;
    }
    parseCompanyDetails(data) {
        // console.log(data)
        const companyId = data.entityUrn.split('fs_normalized_company:')[1];
        const logoData = data.logo.image['com.linkedin.common.VectorImage'];
        this.logo = this.generateLogoPhotos(logoData);
        this.companyId = companyId;
        const loader = new Utils_1.SafeDataLoader(data, this);
        loader.addDetail('description', 'description');
        loader.addDetail('staffCount', 'staffCount');
        loader.addDetail('name', 'companyName');
        loader.addDetail('url', 'url');
        loader.addDetail('industries', 'industries');
        loader.addDetail('headquarter', 'headquarter');
        loader.addDetail('specialities', 'specialities');
        loader.addDetail('followingInfo', 'followingInfo');
        loader.addDetail('universalName', 'universalName');
    }
    getJobListings() {
        return __awaiter(this, void 0, void 0, function* () {
            return this.client.searchJobs([""], { companies: [this.companyId] });
        });
    }
    getUniversalName() { return this.universalName; }
    getDescription() { return this.description; }
    getStaffCount() { return this.staffCount; }
    getCompanyId() { return this.companyId; }
    getCompanyName() { return this.companyName; }
    getUrl() { return this.url; }
    getIndustries() { return this.industries; }
    getLogo() { return this.logo; }
    getHeadquarter() { return this.headquarter; }
    getSpecialities() { return this.specialities; }
}
exports.Company = Company;
function parseCompanySearchResults(searchResponse) {
    var _a, _b;
    try {
        const elements = ((_b = (_a = searchResponse === null || searchResponse === void 0 ? void 0 : searchResponse.data) === null || _a === void 0 ? void 0 : _a.searchDashClustersByAll) === null || _b === void 0 ? void 0 : _b.elements) || [];
        const companyurns = [];
        elements.forEach((element) => {
            if (!element.items)
                return;
            element.items.forEach((item) => {
                var _a;
                const entityResult = (_a = item.item) === null || _a === void 0 ? void 0 : _a.entityResult;
                if (!entityResult)
                    return;
                if (entityResult.trackingUrn && entityResult.title) {
                    companyurns.push(entityResult.trackingUrn.split('urn:li:company:')[1]);
                }
            });
        });
        return companyurns;
    }
    catch (error) {
        console.error('Error parsing company search results:', error);
        return [];
    }
}
