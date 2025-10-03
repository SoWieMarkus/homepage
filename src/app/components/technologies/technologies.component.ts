import { Component, input } from '@angular/core';
import { MatChipsModule } from "@angular/material/chips"
import { Technology } from '../../models/technology';

@Component({
  selector: 'app-technologies',
  imports: [MatChipsModule],
  templateUrl: './technologies.component.html',
  styleUrl: './technologies.component.scss'
})
export class TechnologiesComponent {

  public readonly technologies = input.required<Technology[]>();

  public readonly shouldCenter = input<boolean>(false); //

}
