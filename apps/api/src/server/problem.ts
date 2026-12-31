import { HttpException } from '@nestjs/common'

/** Pesan yang aman ditampilkan ke pengguna. Galat lain dijawab dengan pesan umum. */
export const problem = (status: number, message: string) => new HttpException({ pesan: message }, status)
