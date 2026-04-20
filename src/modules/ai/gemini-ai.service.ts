import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI, CountTokensResponse } from '@google/generative-ai';

@Injectable()
export class GeminiAiService {
  private readonly genAI: GoogleGenerativeAI;
  private readonly logger = new Logger(GeminiAiService.name);
  
  // Choose model based on requirements, e.g., 'gemini-1.5-pro' or 'gemini-1.5-flash'
  private readonly MODEL_NAME = 'gemini-1.5-pro'; 

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      this.logger.error('GEMINI_API_KEY is not defined in the environment variables.');
    }
    this.genAI = new GoogleGenerativeAI(apiKey || 'unconfigured_key');
  }

  /**
   * Generates content from a text prompt and logs token usage.
   * @param prompt The input question or text
   * @returns The generated string
   */
  async generateTextContent(prompt: string): Promise<string> {
    try {
      const model = this.genAI.getGenerativeModel({ model: this.MODEL_NAME });

      // Calculate input tokens for logging
      const inputTokenCount = await model.countTokens(prompt);

      // Generate content
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      // Log the token usages
      this.logTokenUsage(inputTokenCount, response.usageMetadata);

      return text;
    } catch (error) {
      this.logger.error(`Error generating AI content: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to process AI request.');
    }
  }

  /**
   * Internal mechanism to track and log token metrics
   */
  private logTokenUsage(
    inputCount: CountTokensResponse, 
    usageMetadata: any
  ) {
    // Determine the tokens consumed. If standard usage metadata is available from GenAI SDK:
    const promptTokens = usageMetadata?.promptTokenCount || inputCount.totalTokens;
    const candidatesTokens = usageMetadata?.candidatesTokenCount || 0;
    const totalTokens = usageMetadata?.totalTokenCount || promptTokens + candidatesTokens;

    this.logger.log(
      `AI Token Usage - Prompt Tokens: ${promptTokens} | Candidate Tokens: ${candidatesTokens} | Total: ${totalTokens}`,
    );
    
    // Future Note: Consider storing these metrics to a database table like 'AiTokenLogs'
    // for cost analysis and quota management linked to user IDs.
  }
}
