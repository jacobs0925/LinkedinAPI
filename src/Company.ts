import { Client } from "./Client";
import { JobListing } from "./JobListing";
import { SafeDataLoader } from "./Utils";

// TODO:
/*
add create alert for company
add get people
add get posts
look into insights?
*/
interface Artifact {
    width: number;
    expiresAt: number;
    fileIdentifyingUrlPathSegment: string;
    height: number;
}

interface LogoData {
    rootUrl: string;
    artifacts: Artifact[];
}

interface CompanySearchResult {
    companyid: string,
    companyName: string
}

export class Company {
    private client: Client;
    private description: string = "";
    private staffCount: number = 0;
    private companyId: string = "";
    private companyName: string = "";
    private url: string = "";
    private industries: any[] = [];
    private logo: any;
    private headquarter: any;
    private specialities: string[] = [];
    private universalName: string = ""

    constructor(companyData: any, client: Client) {
        this.client = client;
        this.parseCompanyDetails(companyData);
    }

    // static async getCompanyById(companyId: string): Promise<Company>
    // {

    // }

    private generateLogoPhotos(data: LogoData): Record<number, string> 
    {
        const logoPhotos: Record<number, string> = {};

        data.artifacts.forEach((artifact: Artifact) => {
            const width = artifact.width;
            logoPhotos[width] = data.rootUrl + artifact.fileIdentifyingUrlPathSegment;
        });

        return logoPhotos;
    }

    private parseCompanyDetails(data: any): void {
        // console.log(data)
        const companyId = data.entityUrn.split('fs_normalized_company:')[1];
        const logoData = data.logo.image['com.linkedin.common.VectorImage']
        this.logo = this.generateLogoPhotos(logoData);
        this.companyId = companyId;

        const loader = new SafeDataLoader(data, this);

        loader.addDetail('description', 'description');
        loader.addDetail('staffCount', 'staffCount');
        loader.addDetail('name', 'companyName');
        loader.addDetail('url', 'url');
        loader.addDetail('industries', 'industries');
        loader.addDetail('headquarter', 'headquarter');
        loader.addDetail('specialities', 'specialities');
        loader.addDetail('followingInfo','followingInfo');
        loader.addDetail('universalName', 'universalName');
    }
    async getJobListings(): Promise<Promise<JobListing>[]>
    {
        return this.client.searchJobs([""],{companies:[this.companyId]})

    }
    getUniversalName(): string { return this.universalName; }
    getDescription(): string { return this.description; }
    getStaffCount(): number { return this.staffCount; }
    getCompanyId(): string { return this.companyId; }
    getCompanyName(): string { return this.companyName; }
    getUrl(): string { return this.url; }
    getIndustries(): any[] { return this.industries; }
    getLogo(): any { return this.logo; }
    getHeadquarter(): any { return this.headquarter; }
    getSpecialities(): string[] { return this.specialities; }
}

export function parseCompanySearchResults(searchResponse: any): string[] 
{
    try {
        const elements = searchResponse?.data?.searchDashClustersByAll?.elements || [];

        const companyurns: string[] = [];

        elements.forEach((element: { items: any[]; }) => {
            if (!element.items) return;

            element.items.forEach((item: { item: { entityResult: any; }; }) => {
                const entityResult = item.item?.entityResult;
                if (!entityResult) return;

                if (entityResult.trackingUrn && entityResult.title) {
                    companyurns.push(
                        entityResult.trackingUrn.split('urn:li:company:')[1]
                    );
                }
            });
        });

        return companyurns;
    } catch (error) {
        console.error('Error parsing company search results:', error);
        return [];
    }
}