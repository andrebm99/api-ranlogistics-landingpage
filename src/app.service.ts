import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello(): string {
    return `
      <!DOCTYPE html>
      <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>RAN LOGISTICS API</title>
        </head>

        <body style="
          margin: 0;
          padding: 0;
          background-color: black;
          color: white;
          font-family: Arial, sans-serif;
        ">
          <main style="
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
          ">
            <h1>API RAN LOGISTICS</h1>

            <p>
              La API fue desarrollada por André Bayona
            </p>
          </main>
        </body>
      </html>
    `;
  }
}
