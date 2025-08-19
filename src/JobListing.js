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
exports.JobListing = void 0;
exports.parseJobCardUnion = parseJobCardUnion;
const axios_1 = __importDefault(require("axios"));
const Company_1 = require("./Company");
class JobListing {
    constructor(jobDetails, client) {
        this.benefits = [];
        this.companyId = "";
        this.companyName = jobDetails.companyName || "";
        this.jobPostingId = jobDetails.jobPostingId || "";
        this.posterId = jobDetails.posterId || "";
        this.jobLocation = jobDetails.jobLocation || "";
        this.jobPostingTitle = jobDetails.jobPostingTitle || "";
        this.client = client;
        this.employmentStatus = "";
        this.applies = 0;
        this.closed = false;
        this.applied = false;
        this.originalListedAt = 0;
        this.workRemoteAllowed = false;
        this.applyMethod = null;
        this.industries = [];
        this.jobApplicationLimitReached = false;
        this.formattedExperienceLevel = "";
        this.description = "";
        this.views = 0;
    }
    static create(jobDetails, client) {
        return __awaiter(this, void 0, void 0, function* () {
            const instance = new JobListing(jobDetails, client);
            yield instance.lazyLoadJob();
            return instance;
        });
    }
    lazyLoadJob() {
        return __awaiter(this, void 0, void 0, function* () {
            const headers = Object.assign(Object.assign({}, this.client.AUTH_REQUEST_HEADERS), { "Cookie": this.client.cookieHeader, "csrf-token": this.client.csrftoken });
            try {
                const response = yield axios_1.default.get(this.client.baseUrl + `/voyager/api/jobs/jobPostings/${this.jobPostingId}?decorationId=com.linkedin.voyager.deco.jobs.web.shared.WebFullJobPosting-65&topN=1`, { headers: headers });
                this.parseJobDetails(response.data);
            }
            catch (error) {
                console.error("Error loading job details:", error);
                throw error;
            }
        });
    }
    parseJobDetails(data) {
        var _a, _b, _c, _d;
        if (data.companyDetails.hasOwnProperty('com.linkedin.voyager.deco.jobs.web.shared.WebJobPostingCompany')) {
            this.companyDetails = data.companyDetails['com.linkedin.voyager.deco.jobs.web.shared.WebJobPostingCompany'].companyResolutionResult;
        }
        this.employmentStatus = ((_a = data.employmentStatus) === null || _a === void 0 ? void 0 : _a.split(':').pop()) || "";
        this.applies = data.applies || 0;
        this.closed = ((_b = data.applyingInfo) === null || _b === void 0 ? void 0 : _b.closed) || false;
        this.applied = ((_c = data.applyingInfo) === null || _c === void 0 ? void 0 : _c.applied) || false;
        this.originalListedAt = data.originalListedAt || 0;
        this.workRemoteAllowed = data.workRemoteAllowed || false;
        this.applyMethod = data.applyMethod || null;
        this.industries = data.industries || [];
        this.jobApplicationLimitReached = data.jobApplicationLimitReached || false;
        this.formattedExperienceLevel = data.formattedExperienceLevel || "";
        this.description = ((_d = data.description) === null || _d === void 0 ? void 0 : _d.text) || "";
        this.views = data.views || 0;
        this.benefits = data.benefits;
        this.jobLocation = data.formattedLocation;
    }
    // Getter methods for all fields
    saveJob() {
        return __awaiter(this, void 0, void 0, function* () {
            const headers = Object.assign(Object.assign({}, this.client.AUTH_REQUEST_HEADERS), { "Cookie": this.client.cookieHeader, "csrf-token": this.client.csrftoken, 'Content-Type': 'application/json' });
            const payload = {
                "patch": {
                    "$set": {
                        "saved": false
                    }
                }
            };
            const response = yield axios_1.default.post(this.client.baseUrl + `/voyager/api/voyagerFeedDashSaveStates/urn:li:fsd_saveState:(SAVE,urn:li:fsd_jobPosting:${this.jobPostingId})`, payload, {
                headers: headers
            });
            return response.status === 200;
        });
    }
    getCompany() {
        if (this.company === undefined) {
            this.company = new Company_1.Company(this.companyDetails, this.client);
        }
        return this.company;
    }
    getBenefits() { return this.benefits; }
    getJobPostingTitle() { return this.jobPostingTitle; }
    getJobPostingId() { return this.jobPostingId; }
    getPosterId() { return this.posterId; }
    getCompanyName() { return this.companyName; }
    getJobLocation() { return this.jobLocation; }
    getEmploymentStatus() { return this.employmentStatus; }
    getApplies() { return this.applies; }
    getClosed() { return this.closed; }
    getApplied() { return this.applied; }
    getOriginalListedAt() { return this.originalListedAt; }
    getWorkRemoteAllowed() { return this.workRemoteAllowed; }
    getApplyMethod() { return this.applyMethod; }
    getIndustries() { return this.industries; }
    getJobApplicationLimitReached() { return this.jobApplicationLimitReached; }
    getFormattedExperienceLevel() { return this.formattedExperienceLevel; }
    getDescription() { return this.description; }
    getViews() { return this.views; }
}
exports.JobListing = JobListing;
function parseJobCardUnion(data, client) {
    return data.map(item => {
        const jobPostingId = item.jobPosting.entityUrn.split(':').pop();
        return JobListing.create({
            jobPostingTitle: item.jobPostingTitle,
            jobPostingId,
            posterId: item.jobPosting.posterId || '',
            companyName: item.primaryDescription.text,
            jobLocation: item.secondaryDescription ? item.secondaryDescription.text : "",
        }, client);
    });
}
