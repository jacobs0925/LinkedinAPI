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
exports.JobAlert = exports.NotificationType = exports.WorkPlaceType = exports.NotificationFrequency = void 0;
const Utils_1 = require("./Utils");
const axios_1 = __importDefault(require("axios"));
var NotificationFrequency;
(function (NotificationFrequency) {
    NotificationFrequency["DAILY"] = "DAILY";
    NotificationFrequency["WEEKLY"] = "WEEKLY";
})(NotificationFrequency || (exports.NotificationFrequency = NotificationFrequency = {}));
var WorkPlaceType;
(function (WorkPlaceType) {
    WorkPlaceType[WorkPlaceType["ONSITE"] = 1] = "ONSITE";
    WorkPlaceType[WorkPlaceType["REMOTE"] = 2] = "REMOTE";
    WorkPlaceType[WorkPlaceType["HYBRID"] = 3] = "HYBRID";
})(WorkPlaceType || (exports.WorkPlaceType = WorkPlaceType = {}));
var NotificationType;
(function (NotificationType) {
    NotificationType[NotificationType["EMAIL"] = 1] = "EMAIL";
    NotificationType[NotificationType["NOTIFICATION"] = 2] = "NOTIFICATION";
    NotificationType[NotificationType["EMAIL_AND_NOTIFICATION"] = 3] = "EMAIL_AND_NOTIFICATION";
})(NotificationType || (exports.NotificationType = NotificationType = {}));
class JobAlert {
    constructor(alertDetails, client) {
        this.keywords = "";
        this.frequency = NotificationFrequency.DAILY;
        this.workplaceType = [WorkPlaceType.ONSITE];
        this.notificationType = NotificationType.NOTIFICATION;
        this.notifyOnSimilarJobs = false;
        this.locationURN = "";
        this.companies = [];
        this.jobAlertId = "";
        const loader = new Utils_1.SafeDataLoader(alertDetails, this);
        this.client = client;
        loader.addDetail('keywords', 'keywords', true);
        loader.addDetail('locationURN', 'locationURN', true);
        loader.addDetail('frequency', 'frequency');
        loader.addDetail('workplaceType', 'workplaceType');
        loader.addDetail('notificationType', 'notificationType');
        loader.addDetail('notifyOnSimilarJobs', 'notifyOnSimilarJobs');
        loader.addDetail('companies', 'companies');
    }
    static create(alertDetails, client) {
        return __awaiter(this, void 0, void 0, function* () {
            const instance = new JobAlert(alertDetails, client);
            yield instance.init();
            return instance;
        });
    }
    // static async getByID(JobAlertId: string): Promise<JobAlert>
    // {
    // }
    init() {
        return __awaiter(this, void 0, void 0, function* () {
            const companyFilter = `company:List(${this.companies.join(',')}),`;
            const queryStr = `/voyager/api/voyagerJobsDashJobAlerts?jobAlertCreationEntryPoint=COMPANY_JOBS&jobSearchQuery=(origin:JOB_SEARCH_PAGE_OTHER_ENTRY,keywords:${this.keywords},locationUnion:(geoUrn:${encodeURIComponent(this.locationURN)}),selectedFilters:(${this.companies.length > 0 ? companyFilter : ""}workplaceType:List(${this.workplaceType.join(',')})))`;
            const queryBody = {
                "emailEnabled": this.notificationType == 1 || this.notificationType == 3,
                "notificationEnabled": this.notificationType >= 2,
                "frequency": this.frequency,
                "similarJobsEnabled": this.notifyOnSimilarJobs
            };
            const headers = Object.assign(Object.assign({}, this.client.AUTH_REQUEST_HEADERS), { "Cookie": this.client.cookieHeader, "csrf-token": this.client.csrftoken, 'Content-Type': 'application/json' });
            const response = yield axios_1.default.post(this.client.baseUrl + queryStr, queryBody, {
                headers: headers
            });
            const jobAlertID = response.headers.location.split('/voyagerJobsDashJobAlerts/urn%3Ali%3Afsd_jobAlert%3A')[1];
            this.jobAlertId = jobAlertID;
        });
    }
    update() {
        return __awaiter(this, void 0, void 0, function* () {
            const headers = Object.assign(Object.assign({}, this.client.AUTH_REQUEST_HEADERS), { "Cookie": this.client.cookieHeader, "csrf-token": this.client.csrftoken, 'Content-Type': 'application/json' });
            const queryBody = {
                "patch": {
                    "$set": {
                        "emailEnabled": this.notificationType == 1 || this.notificationType == 3,
                        "notificationEnabled": this.notificationType >= 2,
                        "frequency": this.frequency,
                        "similarJobsEnabled": this.notifyOnSimilarJobs
                    }
                }
            };
            const queryURL = `${this.client.baseUrl}/voyager/api/voyagerJobsDashJobAlerts/urn:li:fsd_jobAlert:${this.jobAlertId}`;
            const response = yield axios_1.default.post(queryURL, queryBody, {
                headers: headers
            });
        });
    }
    delete() {
        return __awaiter(this, void 0, void 0, function* () {
            const headers = Object.assign(Object.assign({}, this.client.AUTH_REQUEST_HEADERS), { "Cookie": this.client.cookieHeader, "csrf-token": this.client.csrftoken, 'Content-Type': 'application/json' });
            const queryurl = `${this.client.baseUrl}/voyager/api/voyagerJobsDashJobAlerts/urn:li:fsd_jobAlert:${this.jobAlertId}`;
            const response = yield axios_1.default.delete(queryurl, {
                headers: headers
            });
        });
    }
    getKeywords() {
        return this.keywords;
    }
    getFrequency() {
        return this.frequency;
    }
    getWorkplaceType() {
        return this.workplaceType;
    }
    getNotificationType() {
        return this.notificationType;
    }
    getNotifyOnSimilarJobs() {
        return this.notifyOnSimilarJobs;
    }
    getLocationURN() {
        return this.locationURN;
    }
    getCompanies() {
        return this.companies;
    }
    getJobAlertId() {
        return this.jobAlertId;
    }
    setFrequency(frequency) {
        this.frequency = frequency;
    }
    setNotificationType(notificationType) {
        this.notificationType = notificationType;
    }
    setNotifyOnSimilarJobs(notifyOnSimilarJobs) {
        this.notifyOnSimilarJobs = notifyOnSimilarJobs;
    }
}
exports.JobAlert = JobAlert;
