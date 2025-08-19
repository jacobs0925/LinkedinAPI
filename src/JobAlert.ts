import { Client } from './Client'
import { SafeDataLoader } from './Utils';
import axios from 'axios';

// TODO:
/*
create text to georun api
*/

export interface AlertDetails
{
    keywords: string;
    frequency: NotificationFrequency,
    workplaceType: WorkPlaceType[],
    notificationType: NotificationType,
    notifyOnSimilarJobs: Boolean
}

export enum NotificationFrequency {
    DAILY = "DAILY",
    WEEKLY = "WEEKLY"
}

export enum WorkPlaceType {
    ONSITE = 1,
    REMOTE = 2,
    HYBRID = 3
}

export enum NotificationType {
    EMAIL = 1,
    NOTIFICATION,
    EMAIL_AND_NOTIFICATION
}

export class JobAlert
{
    private client: Client;
    private keywords: string = "";
    private frequency: NotificationFrequency = NotificationFrequency.DAILY;
    private workplaceType: WorkPlaceType[] = [WorkPlaceType.ONSITE];
    private notificationType: NotificationType = NotificationType.NOTIFICATION;
    private notifyOnSimilarJobs: Boolean = false;
    private locationURN: string = "";
    private companies: string[] = [];
    private jobAlertId: string = "";

    constructor(alertDetails: AlertDetails, client: Client)
    {
        const loader = new SafeDataLoader(alertDetails, this);
        this.client = client;
        loader.addDetail('keywords', 'keywords', true);
        loader.addDetail('locationURN', 'locationURN', true);
        loader.addDetail('frequency', 'frequency');
        loader.addDetail('workplaceType', 'workplaceType');
        loader.addDetail('notificationType', 'notificationType');
        loader.addDetail('notifyOnSimilarJobs', 'notifyOnSimilarJobs');
        loader.addDetail('companies', 'companies');
    }

    static async create(alertDetails: AlertDetails, client: Client): Promise<JobAlert> {
        const instance = new JobAlert(alertDetails, client);
        await instance.init();
        return instance;
    }

    // static async getByID(JobAlertId: string): Promise<JobAlert>
    // {

    // }

    private async init()
    {
        const companyFilter = `company:List(${this.companies.join(',')}),`
        const queryStr = `/voyager/api/voyagerJobsDashJobAlerts?jobAlertCreationEntryPoint=COMPANY_JOBS&jobSearchQuery=(origin:JOB_SEARCH_PAGE_OTHER_ENTRY,keywords:${this.keywords},locationUnion:(geoUrn:${encodeURIComponent(this.locationURN)}),selectedFilters:(${this.companies.length > 0 ? companyFilter : ""}workplaceType:List(${this.workplaceType.join(',')})))`
        const queryBody =
        {
            "emailEnabled": this.notificationType == 1 || this.notificationType == 3,
            "notificationEnabled": this.notificationType >= 2,
            "frequency": this.frequency,
            "similarJobsEnabled": this.notifyOnSimilarJobs
        }

        const headers = {
            ...this.client.AUTH_REQUEST_HEADERS,
            "Cookie": this.client.cookieHeader,
            "csrf-token": this.client.csrftoken,
            'Content-Type': 'application/json'
        }

        const response = await axios.post(this.client.baseUrl + queryStr,
            queryBody,
            {
                headers: headers
            });
        const jobAlertID = response.headers.location.split('/voyagerJobsDashJobAlerts/urn%3Ali%3Afsd_jobAlert%3A')[1]
        this.jobAlertId = jobAlertID;
    }

    public async update()
    {
        const headers = {
            ...this.client.AUTH_REQUEST_HEADERS,
            "Cookie": this.client.cookieHeader,
            "csrf-token": this.client.csrftoken,
            'Content-Type': 'application/json'
        }
        const queryBody = 
            { 
                "patch":  { 
                    "$set": { 
                        "emailEnabled": this.notificationType == 1 || this.notificationType == 3,
                        "notificationEnabled": this.notificationType >= 2,
                        "frequency": this.frequency,
                        "similarJobsEnabled": this.notifyOnSimilarJobs 
                    } 
                } 
            }
        const queryURL = `${this.client.baseUrl}/voyager/api/voyagerJobsDashJobAlerts/urn:li:fsd_jobAlert:${this.jobAlertId}`
        const response = await axios.post(queryURL,
            queryBody,
            {
                headers: headers
            });
    }

    public async delete()
    {
        const headers = {
            ...this.client.AUTH_REQUEST_HEADERS,
            "Cookie": this.client.cookieHeader,
            "csrf-token": this.client.csrftoken,
            'Content-Type': 'application/json'
        }
        const queryurl = `${this.client.baseUrl}/voyager/api/voyagerJobsDashJobAlerts/urn:li:fsd_jobAlert:${this.jobAlertId}`
        const response = await axios.delete(queryurl,
            {
                headers: headers
            });
    }
    
    public getKeywords(): string {
        return this.keywords;
    }

    public getFrequency(): NotificationFrequency {
        return this.frequency;
    }

    public getWorkplaceType(): WorkPlaceType[] {
        return this.workplaceType;
    }

    public getNotificationType(): NotificationType {
        return this.notificationType;
    }

    public getNotifyOnSimilarJobs(): Boolean {
        return this.notifyOnSimilarJobs;
    }

    public getLocationURN(): string {
        return this.locationURN;
    }

    public getCompanies(): string[] {
        return this.companies;
    }

    public getJobAlertId(): string {
        return this.jobAlertId;
    }


    public setFrequency(frequency: NotificationFrequency): void {
        this.frequency = frequency;
    }

    public setNotificationType(notificationType: NotificationType): void {
        this.notificationType = notificationType;
    }

    public setNotifyOnSimilarJobs(notifyOnSimilarJobs: Boolean): void {
        this.notifyOnSimilarJobs = notifyOnSimilarJobs;
    }
}