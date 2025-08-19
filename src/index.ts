import { Client } from './Client';
import { JobAlert, NotificationType, WorkPlaceType } from './JobAlert';
import {NotificationFrequency} from './JobAlert'
async function main() {
    const email = '111111111@111111111.edu';
    // const email = '1111111111111@gmail.com'
    const password = '11111111111';

    try {
        const client = await Client.create(email, password);
// 
        // const companies = await client.searchCompanies(['test'],{maxResultCount:2})
        
        const jobArray = await client.searchJobs(
            ['software','engineer'],
            {
                salaryLevel: 2,
                officeLocationType: [2],
                sortBy: 'recent',
                count: 1
            }
        );
        const jobListings = (await Promise.all(jobArray))[0].getCompany();
        console.log(jobListings)
        // const newlistings = await Promise.all(await jobListings[0].getCompany().getJobListings())
        // console.log(newlistings)

        // for (const listing of jobListings) {
        //     console.log(listing.getApplyMethod());
        //     listing.saveJob()
        // }
        // const alertDetails = {
        //     keywords: 'SoftwareEngineer',
        //     frequency: NotificationFrequency.DAILY,  
        //     workplaceType:[ WorkPlaceType.REMOTE],   
        //     notificationType: NotificationType.EMAIL, 
        //     notifyOnSimilarJobs: false,
        //     locationURN: 'urn:li:fsd_geo:102095887',
        //     companies: ['1007957']      
        // };
        // const al = JobAlert.create(alertDetails,client)
    } catch (error) {
        console.error("Error:", error);
    }
}

main();