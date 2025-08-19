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
const Client_1 = require("./Client");
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        const email = '1111111111@uci.edu';
        // const email = '1111111111@gmail.com'
        const password = '1111111';
        try {
            const client = yield Client_1.Client.create(email, password);
            // 
            // const companies = await client.searchCompanies(['test'],{maxResultCount:2})
            const jobArray = yield client.searchJobs(['software', 'engineer'], {
                salaryLevel: 2,
                officeLocationType: [2],
                sortBy: 'recent',
                count: 1
            });
            const jobListings = (yield Promise.all(jobArray))[0].getCompany();
            console.log(jobListings);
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
        }
        catch (error) {
            console.error("Error:", error);
        }
    });
}
main();
