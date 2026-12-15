import { DataSource, Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { CustomerContact } from './entities/customer-contact.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { QueryCustomerDto } from './dto/query-customer.dto';
export type CustomerWithContacts = Customer & {
    contacts: CustomerContact[];
    primaryContact?: {
        fullName: string;
        phone: string | null;
        email: string | null;
    };
    projectCount: number;
    quoteCount: number;
    totalContractValue: number;
};
export interface CustomerHistory {
    summary: {
        projectCount: number;
        quoteCount: number;
        revenue: number;
        pendingTotal: number;
        lastQuoteDate: string | null;
    };
    projects: {
        id: string;
        code: string;
        name: string;
        status: string;
        deadline: string;
        contractValue: number | null;
        progressPct: number;
    }[];
    quotes: {
        id: string;
        code: string;
        title: string;
        status: string;
        quoteDate: string;
        totalAmount: number;
        projectId: string;
        projectName: string | null;
        contactName: string | null;
    }[];
}
export declare function normalizeTaxCode(v: string | null | undefined): string | null;
export declare class CustomersService {
    private repo;
    private contactRepo;
    private dataSource;
    constructor(repo: Repository<Customer>, contactRepo: Repository<CustomerContact>, dataSource: DataSource);
    private loadAggregates;
    private enrich;
    findAll(q: QueryCustomerDto): Promise<CustomerWithContacts[]>;
    findOne(id: string): Promise<CustomerWithContacts>;
    private buildContactEntities;
    private assertTaxCodeUnique;
    create(dto: CreateCustomerDto): Promise<CustomerWithContacts>;
    update(id: string, dto: UpdateCustomerDto): Promise<CustomerWithContacts>;
    private syncContacts;
    updateStatus(id: string, status: string): Promise<CustomerWithContacts>;
    history(id: string): Promise<CustomerHistory>;
    remove(id: string): Promise<void>;
}
