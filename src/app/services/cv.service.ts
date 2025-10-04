import { Injectable, signal, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { CV, CVSchema } from "../models";
import { Observable } from "rxjs";
import z from "zod";

@Injectable({
    providedIn: 'root'
})
export class CVService {

    private readonly http = inject(HttpClient);
    public readonly cv = signal<CV | null>(null);
    public readonly loading = signal<boolean>(false);

    private handleResponse<T>(observable: Observable<T>, responseModel?: z.Schema<T>): Promise<T> {
        return new Promise((resolve, reject) => {
            observable.subscribe({
                next: (response) => {
                    if (!responseModel) {
                        resolve(response);
                        return;
                    }
                    const { success, data, error } = responseModel.safeParse(response);
                    if (!success) {
                        reject(new Error(z.prettifyError(error)));
                        return;
                    }
                    resolve(data);
                },
                error: (error) => {
                    console.error("Error in backend service:", error);
                    reject(new Error(error.error?.error ?? "An error occurred while processing the request."));
                },
            });
        });
    }

    private get<T>(url: string, responseModel?: z.Schema<T>): Promise<T> {
        return this.handleResponse(this.http.get<T>(url), responseModel);
    }

    public async initialize() {
        try {
            this.loading.set(true);
            const cv = await this.get<CV>('cv/cv.json', CVSchema);
            this.cv.set(cv);
        } catch (error) {
            console.error(error);
            this.cv.set(null);
        } finally {
            this.loading.set(false);
        }
    }
}