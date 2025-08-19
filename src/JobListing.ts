import axios from 'axios';
import { Client } from './Client';
import {Company} from './Company';
import { copyFileSync } from 'fs';

export interface JobSearchResult {
    jobPostingTitle: string;
    jobPostingId: string;
    posterId: string;
    companyName: string;
    jobLocation: string;
}

export class JobListing {
    private jobPostingTitle: string;
    private jobPostingId: string;
    private posterId: string;
    private companyName: string;
    private jobLocation: string;
    private employmentStatus: string;
    private applies: number;
    private closed: boolean;
    private applied: boolean;
    private originalListedAt: number;
    private workRemoteAllowed: boolean;
    private applyMethod: any;
    private industries: number[];
    private jobApplicationLimitReached: boolean;
    private formattedExperienceLevel: string;
    private description: string;
    private views: number;
    private client: Client;
    private benefits: string[] = [];
    public company!: Company;
    private companyDetails: any;
    private companyId: string = "";

    private constructor(jobDetails: JobSearchResult, client: Client) {
        this.companyName = jobDetails.companyName || "";
        this.jobPostingId = jobDetails.jobPostingId || "";
        this.posterId = jobDetails.posterId || "";
        this.jobLocation = jobDetails.jobLocation || "";
        this.jobPostingTitle = jobDetails.jobPostingTitle || "";
        this.client = client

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

    static async create(jobDetails: JobSearchResult, client: Client): Promise<JobListing> {
        const instance = new JobListing(jobDetails, client);
        await instance.lazyLoadJob();
        return instance;
    }

    private async lazyLoadJob(): Promise<void> {
        const headers = {
            ...this.client.AUTH_REQUEST_HEADERS,
            "Cookie": this.client.cookieHeader,
            "csrf-token": this.client.csrftoken
        }

        try {
            const response = await axios.get(this.client.baseUrl + `/voyager/api/jobs/jobPostings/${this.jobPostingId}?decorationId=com.linkedin.voyager.deco.jobs.web.shared.WebFullJobPosting-65&topN=1`, { headers: headers });
            this.parseJobDetails(response.data);
        } catch (error) {
            console.error("Error loading job details:", error);
            throw error;
        }
    }

    private parseJobDetails(data: any): void {
        if (data.companyDetails.hasOwnProperty('com.linkedin.voyager.deco.jobs.web.shared.WebJobPostingCompany'))
        {
            this.companyDetails = data.companyDetails['com.linkedin.voyager.deco.jobs.web.shared.WebJobPostingCompany'].companyResolutionResult
        }

        this.employmentStatus = data.employmentStatus?.split(':').pop() || "";
        this.applies = data.applies || 0;
        this.closed = data.applyingInfo?.closed || false;
        this.applied = data.applyingInfo?.applied || false;
        this.originalListedAt = data.originalListedAt || 0;
        this.workRemoteAllowed = data.workRemoteAllowed || false;
        this.applyMethod = data.applyMethod || null;
        this.industries = data.industries || [];
        this.jobApplicationLimitReached = data.jobApplicationLimitReached || false;
        this.formattedExperienceLevel = data.formattedExperienceLevel || "";
        this.description = data.description?.text || "";
        this.views = data.views || 0;
        this.benefits = data.benefits;
        this.jobLocation = data.formattedLocation;
    }

    // Getter methods for all fields
    async saveJob(): Promise<Boolean>
    {
        const headers = {
            ...this.client.AUTH_REQUEST_HEADERS,
            "Cookie": this.client.cookieHeader,
            "csrf-token": this.client.csrftoken,
            'Content-Type':'application/json'
        }
        const payload = {
            "patch": {
                "$set": {
                    "saved": false
                }
            }
        }

        const response = await axios.post(this.client.baseUrl + `/voyager/api/voyagerFeedDashSaveStates/urn:li:fsd_saveState:(SAVE,urn:li:fsd_jobPosting:${this.jobPostingId})`,
           payload,
            {
                headers: headers
            });

        return response.status === 200;
    }
    getCompany(): Company 
    {
        if (this.company === undefined)
        {
            this.company = new Company(this.companyDetails, this.client)
        }
        return this.company 
    }

    getBenefits(): string[] { return this.benefits; }
    getJobPostingTitle(): string { return this.jobPostingTitle; }
    getJobPostingId(): string { return this.jobPostingId; }
    getPosterId(): string { return this.posterId; }
    getCompanyName(): string { return this.companyName; }
    getJobLocation(): string { return this.jobLocation; }
    getEmploymentStatus(): string { return this.employmentStatus; }
    getApplies(): number { return this.applies; }
    getClosed(): boolean { return this.closed; }
    getApplied(): boolean { return this.applied; }
    getOriginalListedAt(): number { return this.originalListedAt; }
    getWorkRemoteAllowed(): boolean { return this.workRemoteAllowed; }
    getApplyMethod(): any { return this.applyMethod; }
    getIndustries(): number[] { return this.industries; }
    getJobApplicationLimitReached(): boolean { return this.jobApplicationLimitReached; }
    getFormattedExperienceLevel(): string { return this.formattedExperienceLevel; }
    getDescription(): string { return this.description; }
    getViews(): number { return this.views; }
}

export function parseJobCardUnion(data: any[], client: Client): Promise<JobListing>[] {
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