import axios from 'axios';
import qs from 'qs';
import { JSDOM } from 'jsdom';
import fs from 'fs';
import path from 'path';
import { JobListing, parseJobCardUnion } from './JobListing'
import { JobAlert } from './JobAlert';
import { getQueryFromResponse } from './Utils';
import { parseCompanySearchResults } from './Company'

// TODO:
/*
make job search location apram a str list and add handling
*/
interface ActualDataElement {
    jobCardUnion: JobCardUnion;
    '$recipeType': string;
}

interface JobCardUnion {
    jobPostingCard: JobPostingCard;
}

interface JobPostingCard {
    title: string;
}

export class Client {
    public cookieHeader: string = "";
    public baseUrl: string;
    private email: string;
    public csrftoken: string = "";
    private password: string;
    public cookies: Map<string, string> = new Map();
    private cookieCacheFile: string;
    public AUTH_REQUEST_HEADERS = {
        "X-Li-User-Agent": "LIAuthLibrary:0.0.3 com.linkedin.android:4.1.881 Asus_ASUS_Z01QD:android_9",
        "User-Agent": "ANDROID OS",
        "X-User-Language": "en",
        "X-User-Locale": "en_US",
        "Accept-Language": "en-us",
    };

    private constructor(email: string, password: string) {
        this.baseUrl = "https://www.linkedin.com";
        this.email = email;
        this.password = password;
        this.cookieCacheFile = path.join(__dirname, 'cookie_cache.json');
    }

    public static async create(email: string, password: string): Promise<Client> {
        const client = new Client(email, password);
        await client.initialize();
        return client;
    }

    private async initialize(): Promise<void> {
        if (this.loadCachedCookies()) {
            console.log("Loaded cached cookies. Client is ready.");
        } else {
            try {
                await this.getBasicCookies();
                await this.authenticate();
                console.log("Client initialization complete.");
            } catch (error) {
                console.error("Error during initialization:", (error as Error).message);
                throw error;
            }
        }
    }

    private setCookiesFromArray(cookies: String[]): void {
        cookies.forEach(cookie => {
            const keyValuePair = cookie.split(';')[0];
            const separatorIndex = keyValuePair.indexOf('=');

            if (separatorIndex > -1) {
                const key = keyValuePair.slice(0, separatorIndex).trim();
                const value = keyValuePair.slice(separatorIndex + 1).trim()

                if (key && value) {
                    this.cookies.set(key, value);
                }
            }
        });

        let cookieHeader = Array.from(this.cookies.entries())
            .map(([key, value]) => `${key}=${value}`)
            .join('; ');
        this.cookieHeader = cookieHeader.replace(/"/g, '')
        let tempcsrftoken = this.cookies.get('JSESSIONID') as string;
        this.csrftoken = tempcsrftoken.replace(/"/g, '');

        this.saveCookiesToCache();
    }

    private saveCookiesToCache(): void {
        const cookieObject = Object.fromEntries(this.cookies);
        fs.writeFileSync(this.cookieCacheFile, JSON.stringify(cookieObject, null, 2));
    }

    private loadCachedCookies(): boolean {
        try {
            if (fs.existsSync(this.cookieCacheFile)) {
                const cookieData = fs.readFileSync(this.cookieCacheFile, 'utf8');
                const cookieObject = JSON.parse(cookieData);
                this.cookies = new Map(Object.entries(cookieObject));
                let cookieHeader = Array.from(this.cookies.entries())
                    .map(([key, value]) => `${key}=${value}`)
                    .join('; ');
                this.cookieHeader = cookieHeader.replace(/"/g, '')
                let tempcsrftoken = this.cookies.get('JSESSIONID') as string;
                this.csrftoken = tempcsrftoken.replace(/"/g, '');
                return true;
            }
        } catch (error) {
            console.error("Error loading cached cookies:", error);
        }
        return false;
    }

    private async authenticate(): Promise<void> 
    {
        try {
            const payload = 
            { 
                "session_key": this.email,
                "session_password": this.password,
                "JSESSIONID": this.csrftoken
            }
            const headers = {
                ...this.AUTH_REQUEST_HEADERS,
                "Cookie": this.cookieHeader,
                "csrf-token": this.csrftoken
            }

            const response = await axios.post(this.baseUrl + `/uas/authenticate`, 
                qs.stringify(payload, { encode: false }),
                {
                headers:headers
            });


            const cookies = response.headers['set-cookie'] as string[];
            this.setCookiesFromArray(cookies);
            
            
        } catch (error) {
            console.error('Failed to authorize:', error);
        }
    }

    private async getBasicCookies(): Promise<void> 
    {
        try {
            const response = await axios.get(this.baseUrl + `/uas/authenticate`, {
                headers: this.AUTH_REQUEST_HEADERS,
                timeout: 5000
            });

            const cookies = response.headers['set-cookie'] as string[];
            this.setCookiesFromArray(cookies);

        } catch (error) {
            console.error('Failed to authorize:', error);
        }
    }

    public async searchCompanies(
        keywords: string[], options:
        {
            locations?: string[],
            hasJobs?: boolean,
            companySize?: number,
            firstConnections?: boolean,
            industries?: string[]
            maxResultCount?: number,
            resultOffset?: number
        }
    
    )
    {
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
                { letter: "B", min: 1, max: 10 },       // 1-10
                { letter: "C", min: 11, max: 50 },      // 11-50
                { letter: "D", min: 51, max: 200 },     // 51-200
                { letter: "E", min: 201, max: 500 },    // 201-500
                { letter: "F", min: 501, max: 1000 },   // 501-1000
                { letter: "G", min: 1001, max: 5000 },  // 1001-5000
                { letter: "H", min: 5001, max: 10000 }, // 5001-10000
                { letter: "I", min: 10001, max: Infinity } // 10001+
            ];

            const companySizeLetter = sizeRanges.find(range =>
                options.companySize as number >= range.min && options.companySize as number <= range.max
            )?.letter;

            queryParams.append('companySize', '%5B' + companySizeLetter + '%5D');
        }

        if (options.industries !== undefined && options.industries.length >= 1) {

            queryParams.append('industryCompanyVertical', '%5B' + options.industries.join('%2C') + '%5D');
        }

        const headers = {
            ...this.AUTH_REQUEST_HEADERS,
            "Cookie": this.cookieHeader,
            "csrf-token": this.csrftoken
        };

        const queryUrl = `${this.baseUrl}/search/results/companies/?${queryParams.toString()}`;

        const response = await axios.get(queryUrl, { headers: headers });
        let req = getQueryFromResponse(response, 'flagshipSearchIntent:SEARCH_SRP,queryParameters:List');

        if (options.resultOffset !== undefined)
        {
            req = req.replace('start:0', `start:${options.resultOffset}`)
        }

        if (options.maxResultCount !== undefined) {
            req = req.replace(',origin:OTHER', `,count:${options.maxResultCount},origin:OTHER`)
        }

        req = req.replace('includeWebMetadata=true','includeWebMetadata=false')
        const companyResultResponse = await axios.get(`${this.baseUrl}${req}`, { headers: headers });
        let data = parseCompanySearchResults(companyResultResponse.data)
        const jsonData = JSON.stringify(response.data, null, 2);  // Convert data to JSON format with pretty printing (2 spaces indentation)

        fs.writeFile('response.html', jsonData, 'utf8', (err) => {
            if (err) {
                console.error("An error occurred while writing to the file:", err);
            } else {
                console.log("File has been successfully written.");
            }
        });
    }

    public async searchJobs(
        keywords: string[],
        options: {
            ageInSeconds?: number,
            salaryLevel?: number,
            officeLocationType?: number[],
            isEasyApply?: boolean,
            location?: string,
            sortBy?: string,
            jobType?: string[],
            jobIndustry?: number[],
            start?: number,
            count?: number,
            companies?: string[]
        } = {}
    ): Promise<Promise<JobListing>[]> {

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
            const jobTypeMap: { [key: string]: string } = {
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

        const headers = {
            ...this.AUTH_REQUEST_HEADERS,
            "Cookie": this.cookieHeader,
            "csrf-token": this.csrftoken
        };

        try {
            const response = await axios.get(queryUrl, { headers: headers });
            let req = getQueryFromResponse(response, '"request":"/voyager/api/voyagerJobsDashJobCards?');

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
            const actualData = await axios.get(this.baseUrl + decodeURIComponent(req), { headers: headers });
            const jobCards = actualData.data.elements.map((element: ActualDataElement) => {
                return element.jobCardUnion.jobPostingCard;
            });
            const jobResults = parseJobCardUnion(jobCards, this)
            return jobResults;
        } catch (error) {
            console.error('Failed to search jobs:', error);
            throw error;
        }
    }

    // private createJobAlert(jobTitleKeywords : string[], notificationType: NotificationType, frequency: NotificationFrequency, worktype: WorkPlaceType): Promise<JobAlert>
    // {
    //     const queryStr = `(origin:JOB_SEARCH_PAGE_OTHER_ENTRY,keywords: ${jobTitleKeywords.join('%')}`
    // }
}